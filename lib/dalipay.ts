type CollectionInput = {
  account_number: string;
  amount: number;
  provider: string;
  external_id: string;
  customer_name: string;
};

function config() {
  const base = process.env.DALIPAY_BASE_URL;
  const publicKey = process.env.DALIPAY_PUBLIC_KEY;
  const secretKey = process.env.DALIPAY_SECRET_KEY;
  if (!base || !publicKey || !secretKey) throw new Error("DaliPay server configuration is incomplete.");
  return { base: base.replace(/\/+$/, ""), publicKey, secretKey };
}

// DALIPAY_BASE_URL is the merchant gateway Base URL from the DaliPay dashboard/support,
// including /api/v1 (the public documentation intentionally uses a placeholder host).
export async function createCollection(input: CollectionInput) {
  const c = config();
  const response = await fetch(c.base, {
    method: "POST",
    headers: {
      "X-Public-Key": c.publicKey,
      "X-Secret-Key": c.secretKey,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ ...input, currency: "TZS" }),
    cache: "no-store"
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success !== true || !payload.data?.uuid) {
    throw new Error(payload.message || `DaliPay request failed (${response.status}).`);
  }
  return payload.data as { uuid: string; reference: string; status: string; amount: number; external_id: string; provider?: string; currency?: string };
}

export async function getCollectionStatus(uuid: string) {
  const c = config();
  const response = await fetch(`${c.base}/${encodeURIComponent(uuid)}/status`, {
    headers: { "X-Public-Key": c.publicKey, "X-Secret-Key": c.secretKey },
    cache: "no-store"
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success !== true || !payload.data?.status) {
    throw new Error(payload.message || `DaliPay status check failed (${response.status}).`);
  }
  return payload.data as { uuid: string; reference: string; status: "processing" | "success" | "failed"; amount: number; external_id: string; provider?: string; currency?: string };
}