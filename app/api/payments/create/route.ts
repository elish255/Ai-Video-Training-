import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminDb } from "@/lib/supabase/admin";
import { createCollection as createDalipayCollection } from "@/lib/dalipay";
import { TEENTI_NETWORK_BY_PROVIDER, TeentiApiError, createCollection as createTeentiCollection, toTeentiPhone } from "@/lib/teenti";
import { getActivePaymentProvider } from "@/lib/payments";
import { randomUUID } from "crypto";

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
    const customerName = String(body.customerName || "").trim();
    if (!packageId || !/^(?:\+?255|0)\d{9}$/.test(phone) || !["Tigo","Airtel","Halopesa","Azampesa","Mpesa"].includes(provider) || !customerName) {
      return NextResponse.json({ error: "Taarifa ulizoingiza si sahihi." }, { status: 400 });
    }

    const { data: pkg, error: packageError } = await adminDb.from("avt_packages").select("id,name,price_tzs,is_active").eq("id", packageId).eq("is_active", true).single();
    if (packageError || !pkg) return NextResponse.json({ error: "Kifurushi hakipatikani." }, { status: 404 });

    const gateway = await getActivePaymentProvider();
    const teentiNetwork = gateway === "teenti" ? TEENTI_NETWORK_BY_PROVIDER[provider] : undefined;
    if (gateway === "teenti" && !teentiNetwork) {
      return NextResponse.json({ error: "Mtandao huu haupatikani kwa malipo haya. Chagua Mpesa, Tigo, Airtel au Halopesa." }, { status: 400 });
    }

    const externalId = `INV-${Date.now().toString(36)}-${randomUUID().slice(0,8)}`.slice(0,30).toUpperCase();
    const { data: payment, error: insertError } = await adminDb.from("avt_payments").insert({
      user_id: user.id, package_id: pkg.id, amount_tzs: pkg.price_tzs, phone, provider,
      external_id: externalId, status: "initiating", gateway
    }).select("id").single();
    if (insertError || !payment) throw new Error("Imeshindikana kuhifadhi malipo.");

    try {
      if (gateway === "teenti" && teentiNetwork) {
        const collection = await createTeentiCollection({
          reference: externalId,
          amount: pkg.price_tzs,
          phone: toTeentiPhone(phone),
          network: teentiNetwork,
          description: `AVT ${pkg.name}`,
        });
        if (collection.status === "failed") {
          throw new TeentiApiError(422, "collection_failed", collection.failure_reason || "Malipo hayakuweza kuanzishwa.");
        }
      } else {
        const collection = await createDalipayCollection({ account_number: phone, amount: pkg.price_tzs, provider, external_id: externalId, customer_name: customerName });
        await adminDb.from("avt_payments").update({ dalipay_uuid: collection.uuid, dalipay_reference: collection.reference }).eq("id", payment.id);
      }
      await adminDb.from("avt_payments").update({ status: "processing" }).eq("id", payment.id);
      return NextResponse.json({ paymentId: payment.id, status: "processing" });
    } catch (gatewayError) {
      const isDefinitiveFailure = gateway === "dalipay" || (gatewayError instanceof TeentiApiError && gatewayError.status < 500);
      if (!isDefinitiveFailure) {
        // The outcome is unknown (timeout or server error). The status check confirms with Teenti by reference, so the customer is not charged twice.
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
