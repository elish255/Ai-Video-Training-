import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminDb } from "@/lib/supabase/admin";
import { createCollection as createDalipayCollection } from "@/lib/dalipay";
import { SplashPayApiError, createMobileMoneyPayment, toSplashPayPhone } from "@/lib/splashpay";
import { getActivePaymentProvider } from "@/lib/payments";
import { randomUUID } from "crypto";
import { createPaymentEmailAlias } from "@/lib/email-alias";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Tafadhali ingia kwanza." }, { status: 401 });

    const body = await req.json();
    const packageId = String(body.packageId || "");
    const phone = String(body.phone || "").replace(/\s+/g, "");
    const provider = String(body.provider || "");
    const { data: profile, error: profileError } = await adminDb
      .from("avt_profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) throw profileError;

    const customerName = String(profile?.full_name || user.user_metadata?.full_name || body.customerName || "").trim();
    if (!packageId || !/^(?:\+?255|0)\d{9}$/.test(phone) || !["Tigo","Airtel","Halopesa","Azampesa","Mpesa"].includes(provider) || customerName.length < 2 || customerName.length > 120) {
      return NextResponse.json({ error: "Taarifa ulizoingiza si sahihi." }, { status: 400 });
    }

    const { data: pkg, error: packageError } = await adminDb.from("avt_packages").select("id,name,price_tzs,is_active").eq("id", packageId).eq("is_active", true).single();
    if (packageError || !pkg) return NextResponse.json({ error: "Kifurushi hakipatikani." }, { status: 404 });

    const gateway = await getActivePaymentProvider();
    const externalId = `INV-${Date.now().toString(36)}-${randomUUID().slice(0,8)}`.slice(0,30).toUpperCase();
    const { data: payment, error: insertError } = await adminDb.from("avt_payments").insert({
      user_id: user.id, package_id: pkg.id, amount_tzs: pkg.price_tzs, phone, provider,
      external_id: externalId, status: "initiating", gateway
    }).select("id").single();
    if (insertError || !payment) throw new Error("Imeshindikana kuhifadhi malipo.");

    try {
      if (gateway === "splashpay") {
        const result = await createMobileMoneyPayment({
          reference: externalId,
          amount: pkg.price_tzs,
          phone: toSplashPayPhone(phone),
          customerName,
          customerEmail: createPaymentEmailAlias(customerName, user.id),
          idempotencyKey: externalId,
        });
        if (
          result.reference !== externalId ||
          Number(result.amount) !== Number(pkg.price_tzs) ||
          result.currency !== "TZS"
        ) {
          throw new Error("Taarifa za malipo kutoka SplashPay hazilingani na ombi hili.");
        }
        await adminDb.from("avt_payments").update({ provider_reference: result.provider_reference }).eq("id", payment.id);
      } else {
        const collection = await createDalipayCollection({ account_number: phone, amount: pkg.price_tzs, provider, external_id: externalId, customer_name: customerName });
        await adminDb.from("avt_payments").update({ dalipay_uuid: collection.uuid, dalipay_reference: collection.reference }).eq("id", payment.id);
      }
      await adminDb.from("avt_payments").update({ status: "processing" }).eq("id", payment.id);
      return NextResponse.json({ paymentId: payment.id, status: "processing" });
    } catch (gatewayError) {
      const isDefinitiveFailure = gateway === "dalipay" || (
        gatewayError instanceof SplashPayApiError &&
        gatewayError.status < 500 &&
        gatewayError.code !== "DUPLICATE_REQUEST"
      );
      if (!isDefinitiveFailure) {
        // Unknown provider outcomes remain pollable by the same merchant reference; never retry as a new charge.
        await adminDb.from("avt_payments").update({ status: "processing" }).eq("id", payment.id);
        return NextResponse.json({ paymentId: payment.id, status: "processing" });
      }
      await adminDb.from("avt_payments").update({ status: "failed", failure_reason: gatewayError instanceof Error ? gatewayError.message : "Gateway error" }).eq("id", payment.id);
      throw gatewayError;
    }
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Hitilafu ya server." }, { status: 500 });
  }
}
