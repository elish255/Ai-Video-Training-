"use client";
import { MessageCircle } from "lucide-react";

type CustomerServiceLinkProps = {
  whatsapp: string;
  paymentRequired: boolean;
  onPaymentRequired: () => void;
};

export function CustomerServiceLink({ whatsapp, paymentRequired, onPaymentRequired }: CustomerServiceLinkProps) {
  if (!paymentRequired) {
    return (
      <a
        className="customer-float"
        href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
        target="_blank"
        rel="noreferrer"
        aria-label="Customer service WhatsApp"
      >
        <MessageCircle size={25} />
        <span>Huduma kwa wateja</span>
      </a>
    );
  }

  function goToPayment() {
    onPaymentRequired();
    document.getElementById("malipo")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <button type="button" className="customer-float" onClick={goToPayment}>
      <MessageCircle size={25} />
      <span>Huduma kwa wateja</span>
    </button>
  );
}
