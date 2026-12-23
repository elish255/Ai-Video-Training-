import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminDb } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function forbidden(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return forbidden("Ingia kwanza ili kufungua huduma kwa wateja.", 401);

    const { data: subscriptions, error: subscriptionError } = await adminDb
      .from("avt_subscriptions")
      .select("id,payment_id,starts_at,expires_at")
      .eq("user_id", user.id)
      .eq("status", "active");
    if (subscriptionError) throw subscriptionError;

    const now = Date.now();
    let hasPaidAccess = false;
    for (const subscription of subscriptions ?? []) {
      const started = Date.parse(subscription.starts_at) <= now;
      const notExpired = !subscription.expires_at || Date.parse(subscription.expires_at) > now;
      if (!started || !notExpired) continue;

      const { data: payment, error: paymentError } = await adminDb
        .from("avt_payments")
        .select("id")
        .eq("id", subscription.payment_id)
        .eq("user_id", user.id)
        .eq("status", "success")
        .maybeSingle();
      if (paymentError) throw paymentError;
      if (payment) {
        hasPaidAccess = true;
        break;
      }
    }

    if (!hasPaidAccess) return forbidden("Kamilisha malipo ya kifurushi ili upate huduma kwa wateja.", 403);

    const { data: settings, error: settingsError } = await adminDb
      .from("avt_site_settings")
      .select("customer_whatsapp")
      .eq("id", 1)
      .maybeSingle();
    if (settingsError) throw settingsError;

    const phone = String(settings?.customer_whatsapp ?? "").replace(/\D/g, "");
    if (!/^255\d{9}$/.test(phone)) {
      return forbidden("Namba ya huduma kwa wateja haijawekwa kwa sasa.", 404);
    }

    return NextResponse.redirect(`https://wa.me/${phone}`, {
      status: 303,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return forbidden("Imeshindikana kuthibitisha malipo yako. Jaribu tena.", 500);
  }
}
