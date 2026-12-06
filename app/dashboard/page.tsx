import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { adminDb } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/");

  const { data: subs } = await adminDb.from("subscriptions")
    .select("id,status,expires_at,package_id,packages(name,features)")
    .eq("user_id", user.id).eq("status", "active")
    .order("created_at", { ascending: false }).limit(1);

  const subscription = subs?.[0];
  let inviteUrl: string | null = null;
  if (subscription) {
    const { data: group } = await adminDb.from("training_groups")
      .select("whatsapp_invite_url").eq("package_id", subscription.package_id)
      .eq("is_active", true).maybeSingle();
    inviteUrl = group?.whatsapp_invite_url || null;
  }

  return <main className="wrap" style={{paddingTop:55,minHeight:"80vh"}}>
    <a className="brand" href="/">AI VIDEO<span> TRAINING</span></a>
    <section className="section"><span className="eyebrow">STUDENT DASHBOARD</span><h2>Karibu kwenye mafunzo!</h2><p className="sub">Akaunti: {user.email}</p>
      {subscription ? <div className="card"><span className="tag">SUBSCRIPTION ACTIVE</span><h3>{(subscription.packages as any)?.name || "AI Video Training"}</h3><p className="sub">Malipo yako yamethibitishwa. Karibu kwenye mafunzo!</p>
        {inviteUrl ? <a className="btn" href={inviteUrl} target="_blank" rel="noreferrer">Jiunge na WhatsApp Group</a> : <div className="notice">Malipo yamefanikiwa. Admin bado hajaweka WhatsApp group link ya package hii.</div>}
      </div> : <div className="card"><h3>Bado huna kifurushi kinachotumika</h3><p className="sub">Chagua package na ukamilishe malipo ili ufunguliwe mafunzo.</p><Link className="btn" href="/#packages">Chagua package</Link></div>}
    </section>
  </main>;
}