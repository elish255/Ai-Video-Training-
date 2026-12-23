"use client";
import { MessageCircle } from "lucide-react";

type CustomerServiceLinkProps = {
  hasAccess: boolean;
  onAccessRequired: () => void;
};

export function CustomerServiceLink({ hasAccess, onAccessRequired }: CustomerServiceLinkProps) {
  if (hasAccess) {
    return (
      <a
        className="customer-float"
        href="/api/support-contact"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Huduma kwa wateja kupitia WhatsApp"
      >
        <MessageCircle size={25} />
        <span>Huduma kwa wateja</span>
      </a>
    );
  }

  function goToPayment() {
    onAccessRequired();
    const destination = document.getElementById("malipo") ?? document.getElementById("jiunge");
    destination?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <button type="button" className="customer-float" onClick={goToPayment}>
      <MessageCircle size={25} />
      <span>Huduma kwa wateja</span>
    </button>
  );
}
