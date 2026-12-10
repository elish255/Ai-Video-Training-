import { adminDb } from "@/lib/supabase/admin";
import { getCollectionStatus as getDalipayCollectionStatus } from "@/lib/dalipay";
import { TeentiApiError, getCollectionByReference, toFinalStatus, type TeentiCollection } from "@/lib/teenti";

export type PaymentGateway = "dalipay" | "teenti";
export type PaymentStatus = "initiating" | "processing" | "success" | "failed";

export type StoredPayment = {
  id: string;
  user_id: string;
  amount_tzs: number;
  provider: string;
  external_id: string;
  dalipay_uuid: string | null;
  gateway: PaymentGateway;
  status: PaymentStatus;
  created_at: string;
};

// Teenti answers 404 until a collection exists. Only after this grace period is a missing collection treated as never created.
const TEENTI_NOT_FOUND_GRACE_MS = 5 * 60 * 1000;

export async function getActivePaymentProvider(): Promise<PaymentGateway> {
  const { data, error } = await adminDb.from("avt_site_settings").select("payment_provider").eq("id", 1).maybeSingle();
  if (error) throw error;
  return data?.payment_provider === "teenti" ? "teenti" : "dalipay";
}

// Each payment is checked with the gateway that created it, so switching the active provider never affects it.
export async function refreshPaymentStatus(payment: StoredPayment): Promise<PaymentStatus> {
  if (payment.status !== "processing") return payment.status;
  return payment.gateway === "teenti" ? refreshTeentiPayment(payment) : refreshDalipayPayment(payment);
}

async function settlePayment(paymentId: string, status: "success" | "failed") {
  const { error } = await adminDb.rpc("avt_finalize_payment", { p_payment_id: paymentId, p_new_status: status });
  if (error) throw error;
}

async function refreshDalipayPayment(payment: StoredPayment): Promise<PaymentStatus> {
  if (!payment.dalipay_uuid) return payment.status;
  const result = await getDalipayCollectionStatus(payment.dalipay_uuid);
  if (
    result.external_id !== payment.external_id ||
    Number(result.amount) !== Number(payment.amount_tzs) ||
    (result.currency && result.currency !== "TZS") ||
    (result.provider && result.provider !== payment.provider)
  ) {
    throw new Error("Taarifa za malipo kutoka DaliPay hazilingani na ombi hili. Wasiliana na huduma kwa wateja.");
  }
  if (result.status === "success" || result.status === "failed") await settlePayment(payment.id, result.status);
  return result.status;
}

async function refreshTeentiPayment(payment: StoredPayment): Promise<PaymentStatus> {
  let collection: TeentiCollection;
  try {
    collection = await getCollectionByReference(payment.external_id);
  } catch (error) {
    if (error instanceof TeentiApiError && error.status === 404) {
      const ageMs = Date.now() - new Date(payment.created_at).getTime();
      if (ageMs < TEENTI_NOT_FOUND_GRACE_MS) return "processing";
      await settlePayment(payment.id, "failed");
      return "failed";
    }
    throw error;
  }

  if (
    collection.reference !== payment.external_id ||
    Number(collection.amount) !== Number(payment.amount_tzs) ||
    collection.currency !== "TZS"
  ) {
    throw new Error("Taarifa za malipo kutoka Teenti hazilingani na ombi hili. Wasiliana na huduma kwa wateja.");
  }

  const finalStatus = toFinalStatus(collection.status);
  if (!finalStatus) return "processing";
  await settlePayment(payment.id, finalStatus);
  return finalStatus;
}
