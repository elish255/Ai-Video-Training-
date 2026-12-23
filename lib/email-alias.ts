const PAYMENT_EMAIL_DOMAIN = "aivideotraining.site";

export function createPaymentEmailAlias(fullName: string, userId: string) {
  const nameSlug = fullName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 31)
    .replace(/\.+$/g, "");
  const safeUserId = userId.replace(/[^a-f0-9]/gi, "").toLowerCase();

  if (!/^[a-f0-9]{32}$/.test(safeUserId)) {
    throw new Error("A valid user ID is required to create a unique payment email alias.");
  }

  return `${nameSlug || "mwanafunzi"}.${safeUserId}@${PAYMENT_EMAIL_DOMAIN}`;
}
