const BASE_URL = "https://api.splashpay.co.tz/api/v1";
const REQUEST_TIMEOUT_MS = 15_000;

type SplashPayPayment = {
  reference: string;
  provider_reference: string | null;
  amount: string | number;
  currency: string;
  status: "pending" | "processing" | "success" | "failed" | "cancelled" | "expired";
};

type SplashPayPayload = {
  status?: string;
  code?: string;
  message?: string;
  data?: SplashPayPayment;
};

export class SplashPayApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "SplashPayApiError";
  }
}

function getCredentials() {
  const apiKey = process.env.SPLASHPAY_API_KEY;
  const apiSecret = process.env.SPLASHPAY_API_SECRET;
  if (!apiKey || !apiSecret) throw new Error("SplashPay server configuration is incomplete.");
  return { apiKey, apiSecret };
}

function isPayment(value: unknown): value is SplashPayPayment {
  if (!value || typeof value !== "object") return false;
  const payment = value as Partial<SplashPayPayment>;
  return (
    typeof payment.reference === "string" &&
    (typeof payment.amount === "number" || typeof payment.amount === "string") &&
    typeof payment.currency === "string" &&
    ["pending", "processing", "success", "failed", "cancelled", "expired"].includes(payment.status as string)
  );
}

async function splashPayRequest(path: string, body: Record<string, unknown>, idempotencyKey?: string) {
  const { apiKey, apiSecret } = getCredentials();
  const response = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-API-KEY": apiKey,
      "X-API-SECRET": apiSecret,
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const payload = (await response.json().catch(() => ({}))) as SplashPayPayload;
  if (!response.ok || payload.status === "error") {
    throw new SplashPayApiError(
      response.status,
      payload.code ?? "UNKNOWN_ERROR",
      payload.message ?? `SplashPay request failed (${response.status}).`,
    );
  }
  return payload;
}

export function toSplashPayPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `255${digits.slice(1)}` : digits;
}

export async function createMobileMoneyPayment(input: {
  reference: string;
  amount: number;
  phone: string;
  customerName: string;
  customerEmail: string;
  idempotencyKey: string;
}): Promise<SplashPayPayment> {
  const payload = await splashPayRequest(
    "/payments/mobile-money",
    {
      amount: input.amount,
      currency: "TZS",
      reference: input.reference,
      phone: input.phone,
      customer_name: input.customerName,
      customer_email: input.customerEmail,
    },
    input.idempotencyKey,
  );
  if (!isPayment(payload.data)) throw new Error("SplashPay ilirudisha majibu yasiyotambulika.");
  return payload.data;
}

export async function getMobileMoneyPaymentStatus(reference: string): Promise<SplashPayPayment> {
  const payload = await splashPayRequest("/payments/check-status", { reference });
  if (!isPayment(payload.data)) throw new Error("SplashPay ilirudisha majibu ya status yasiyotambulika.");
  return payload.data;
}

export function toFinalSplashPayStatus(
  status: SplashPayPayment["status"],
): "success" | "failed" | null {
  if (status === "success") return "success";
  if (status === "failed" || status === "cancelled" || status === "expired") return "failed";
  return null;
}
