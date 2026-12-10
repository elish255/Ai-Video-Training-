const BASE_URL = "https://teenti.com/api/v1";
const REQUEST_TIMEOUT_MS = 15_000;

export type TeentiNetwork = "mpesa" | "mixx" | "airtel" | "halopesa";

export const TEENTI_NETWORK_BY_PROVIDER: Partial<Record<string, TeentiNetwork>> = {
  Mpesa: "mpesa",
  Tigo: "mixx",
  Airtel: "airtel",
  Halopesa: "halopesa",
};

export type TeentiCollection = {
  id: string;
  reference: string | null;
  status: "pending" | "succeeded" | "failed" | "cancelled";
  amount: number;
  currency: string;
  failure_reason: string | null;
};

export type CreateTeentiCollectionInput = {
  reference: string;
  amount: number;
  phone: string;
  network: TeentiNetwork;
  description: string;
};

type TeentiErrorPayload = {
  error?: { code?: string; message?: string; collection?: TeentiCollection };
};

export class TeentiApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly collection?: TeentiCollection;

  constructor(status: number, code: string, message: string, collection?: TeentiCollection) {
    super(message);
    this.name = "TeentiApiError";
    this.status = status;
    this.code = code;
    this.collection = collection;
  }
}

function requireApiKey() {
  const key = process.env.TEENTI_API_KEY;
  if (!key) throw new Error("Teenti server configuration is incomplete.");
  return key;
}

export function toTeentiPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `255${digits.slice(1)}` : digits;
}

async function teentiRequest(path: string, init?: { method?: "GET" | "POST"; body?: string }) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${requireApiKey()}`, "Content-Type": "application/json" },
    body: init?.body,
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const payload = (await response.json().catch(() => ({}))) as TeentiErrorPayload & Partial<TeentiCollection>;
  return { response, payload };
}

function toApiError(status: number, payload: TeentiErrorPayload) {
  return new TeentiApiError(
    status,
    payload.error?.code ?? "unknown_error",
    payload.error?.message ?? `Teenti request failed (${status}).`,
    payload.error?.collection,
  );
}

// A 409 duplicate_reference carries the existing collection, so a retry never charges the customer twice.
export async function createCollection(input: CreateTeentiCollectionInput): Promise<TeentiCollection> {
  const { response, payload } = await teentiRequest("/collections", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (response.status === 409 && payload.error?.collection) return payload.error.collection;
  if (!response.ok) throw toApiError(response.status, payload);
  return payload as TeentiCollection;
}

export async function getCollectionByReference(reference: string): Promise<TeentiCollection> {
  const { response, payload } = await teentiRequest(`/collections/${encodeURIComponent(reference)}`);
  if (!response.ok) throw toApiError(response.status, payload);
  return payload as TeentiCollection;
}

export function toFinalStatus(status: TeentiCollection["status"]): "success" | "failed" | null {
  if (status === "succeeded") return "success";
  if (status === "failed" || status === "cancelled") return "failed";
  return null;
}
