import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminDb } from "@/lib/supabase/admin";
import { getCollectionStatus } from "@/lib/dalipay";

export const runtime = "nodejs";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const { data: payment } = await adminDb.from("avt_payments").select("*").eq("id", id).eq("user_id", user.id).single();
    if (!payment) return NextResponse.json({ error: "Malipo hayajapatikana." }, { status: 404 });

    if (payment.status === "processing" && payment.dalipay_uuid) {
      const result = await getCollectionStatus(payment.dalipay_uuid);
      if (result.external_id !== payment.external_id || Number(result.amount) !== Number(payment.amount_tzs) || (result.currency && result.currency !== "TZS") || (result.provider && result.provider !== payment.provider)) {
        throw new Error("Taarifa za malipo kutoka DaliPay hazilingani na ombi hili. Wasiliana na huduma kwa wateja.");
      }
      if (result.status === "success" || result.status === "failed") {
        const { error: finalizeError } = await adminDb.rpc("avt_finalize_payment", { p_payment_id: payment.id, p_new_status: result.status });
        if (finalizeError) throw finalizeError;
      }
      return NextResponse.json({ status: result.status }, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ status: payment.status }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Status check failed." }, { status: 500 });
  }
}