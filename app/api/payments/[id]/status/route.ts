import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminDb } from "@/lib/supabase/admin";
import { refreshPaymentStatus, type StoredPayment } from "@/lib/payments";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const { data: payment } = await adminDb.from("avt_payments").select("*").eq("id", id).eq("user_id", user.id).single();
    if (!payment) return NextResponse.json({ error: "Malipo hayajapatikana." }, { status: 404 });

    const status = await refreshPaymentStatus(payment as StoredPayment);
    return NextResponse.json({ status }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Status check failed." }, { status: 500 });
  }
}
