import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminDb } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: active } = await adminDb
    .from("avt_subscriptions").select("package_id")
    .eq("user_id", user.id).eq("status", "active")
    .order("created_at", { ascending: false }).limit(1).maybeSingle();

  if (!active) return NextResponse.json({ error: "Hakuna subscription inayotumika." }, { status: 403 });

  const { data: group } = await adminDb
    .from("avt_training_groups").select("whatsapp_invite_url")
    .eq("package_id", active.package_id).eq("is_active", true).maybeSingle();

  if (!group) return NextResponse.json({ error: "WhatsApp group link bado haijawekwa na admin." }, { status: 404 });
  return NextResponse.json({ url: group.whatsapp_invite_url });
}