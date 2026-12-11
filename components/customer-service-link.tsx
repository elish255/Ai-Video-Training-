"use client";
import { useRef } from "react";
import { MessageCircle } from "lucide-react";

type CustomerServiceLinkProps = {
  whatsapp: string;
  paymentRequired: boolean;
};

export function CustomerServiceLink({ whatsapp, paymentRequired }: CustomerServiceLinkProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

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
    dialogRef.current?.close();
    document.getElementById("malipo")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <button
        type="button"
        className="customer-float"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        <MessageCircle size={25} />
        <span>Huduma kwa wateja</span>
      </button>
      <dialog
        ref={dialogRef}
        className="formbox"
        aria-labelledby="payment-required-title"
        style={{ maxWidth: 420, width: "calc(100% - 32px)" }}
      >
        <h3 id="payment-required-title">LIPIA KIFURUSHI CHA MAFUNZO KWANZA</h3>
        <p className="sub">Huduma kwa wateja itapatikana baada ya malipo ya kifurushi kukamilika.</p>
        <button type="button" className="btn" onClick={goToPayment}>
          Nenda kwenye malipo
        </button>
      </dialog>
    </>
  );
}
