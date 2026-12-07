import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminDb } from "@/lib/supabase/admin";

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Ingia kwenye akaunti yako kwanza." }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Notification ID haipo." }, { status: 400 });

  const { data, error } = await adminDb
    .from("avt_notifications")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return NextResponse.json({ error: "Imeshindikana kuondoa notification." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Notification haijapatikana." }, { status: 404 });

  return NextResponse.json({ success: true });
}
