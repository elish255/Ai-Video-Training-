import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminDb } from "@/lib/supabase/admin";
import { sendSpringTechSms } from "@/lib/springtech";

export const runtime = "nodejs";

function normalizePhone(raw: string) {
  const p = raw.trim().replace(/[\s().-]/g, "").replace(/^\+/, "").replace(/^00/, "");
  return /^\d{8,15}$/.test(p) ? p : null;
}

export async function POST(req: NextRequest) {
  let reservedUserId: string | null = null;
  try {
    const supabase = await createClient();
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return NextResponse.json({ error: "Session haijapatikana. Ingia tena." }, { status: 401 });

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return NextResponse.json({ error: "Akaunti haijathibitishwa." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const phone = normalizePhone(String(body.phone || ""));
    const authenticatedPhone = normalizePhone(String(user.phone || ""));
    if (!phone || !authenticatedPhone || phone !== authenticatedPhone) {
      return NextResponse.json({ error: "Namba ya SMS lazima ilingane na namba iliyotumika kufungua akaunti." }, { status: 400 });
    }

    const username = String(user.user_metadata?.username || `mwanafunzi-${phone.slice(-4)}`).trim();
    const message = `Habari ${username}, karibu AI Video Training. Tembelea akaunti yako chagua Kifurushi unachotaka na Anza Mafunzo Hapo hapo https://aivideotraining.site/`;

    // Unique user_id prevents repeated welcome SMS for the same account.
    const { error: reserveError } = await adminDb
      .from("avt_signup_sms_log")
      .insert({ user_id: user.id, phone, status: "sending" });
    if (reserveError) {
      const { data: existing } = await adminDb
        .from("avt_signup_sms_log")
        .select("status")
        .eq("user_id", user.id)
        .maybeSingle();
      if (existing?.status === "sent") return NextResponse.json({ success: true, alreadySent: true });
      return NextResponse.json({ error: "Ujumbe wa karibu tayari unaendelea au ulijaribiwa. Wasiliana na huduma kwa wateja ikiwa haujaupata." }, { status: 409 });
    }
    reservedUserId = user.id;

    await sendSpringTechSms(phone, message);

    const { error: updateError } = await adminDb
      .from("avt_signup_sms_log")
      .update({ status: "sent", sent_at: new Date().toISOString() })
      .eq("user_id", user.id);
    if (updateError) throw new Error("SMS imetumwa lakini kumbukumbu yake haijahifadhiwa.");

    return NextResponse.json({ success: true, senderId: process.env.SPRINGTECH_SENDER_ID || "SMART EARN" });
  } catch (error) {
    if (reservedUserId) {
      await adminDb.from("avt_signup_sms_log").delete().eq("user_id", reservedUserId);
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Imeshindikana kutuma SMS ya karibu." },
      { status: 502 }
    );
  }
}
