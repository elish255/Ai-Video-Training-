import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";

const PAYMENT_PROVIDERS = ["dalipay", "splashpay"];

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { data, error } = await adminDb
    .from("avt_site_settings")
    .select("customer_whatsapp,payment_provider")
    .eq("id", 1)
    .maybeSingle();
  if (error) {
    return NextResponse.json({ error: "Imeshindikana kupakia mipangilio." }, { status: 500 });
  }

  return NextResponse.json(
    { customer_whatsapp: data?.customer_whatsapp ?? "", payment_provider: data?.payment_provider ?? "dalipay" },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const update: { id: number; updated_at: string; customer_whatsapp?: string; payment_provider?: string } = {
      id: 1,
      updated_at: new Date().toISOString(),
    };

    if (body.customer_whatsapp !== undefined) {
      const phone = String(body.customer_whatsapp || "").replace(/\D/g, "");
      if (phone && !/^255\d{9}$/.test(phone)) {
        return NextResponse.json({ error: "Tumia namba ya WhatsApp ya Tanzania kwa muundo 255XXXXXXXXX." }, { status: 400 });
      }
      update.customer_whatsapp = phone;
    }

    if (body.payment_provider !== undefined) {
      const provider = String(body.payment_provider);
      if (!PAYMENT_PROVIDERS.includes(provider)) {
        return NextResponse.json({ error: "Chagua mtoa huduma sahihi wa malipo." }, { status: 400 });
      }
      update.payment_provider = provider;
    }

    const { error } = await adminDb.from("avt_site_settings").upsert(update);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Imeshindikana kuhifadhi mipangilio." }, { status: 500 });
  }
}
