"use client";

import { useState } from "react";

type Notification = {
  id: string;
  title: string;
  body: string;
  created_at: string;
};

export default function NotificationBanner({ initialNotifications }: { initialNotifications: Notification[] }) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function dismiss(id: string) {
    setBusyId(id);
    setError("");
    try {
      const response = await fetch(`/api/notifications?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Imeshindikana kuondoa taarifa.");
      setNotifications((current) => current.filter((item) => item.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Imeshindikana kuondoa taarifa.");
    } finally {
      setBusyId(null);
    }
  }

  if (!notifications.length) return null;

  return (
    <section aria-label="Taarifa kutoka AI Video Training" style={{ margin: "22px 0 26px" }}>
      <h3 style={{ margin: "0 0 12px" }}>Taarifa zako</h3>
      <div style={{ display: "grid", gap: 12 }}>
        {notifications.map((notification) => (
          <article
            key={notification.id}
            style={{
              background: "linear-gradient(120deg, #087f45 0%, #10a85e 100%)",
              color: "#ffffff",
              border: "1px solid rgba(134,239,172,.55)",
              borderRadius: 16,
              padding: "16px",
              boxShadow: "0 10px 28px rgba(16,168,94,.16)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".08em", textTransform: "uppercase", color: "#d1fae5" }}>
                TAARIFA MPYA
              </span>
              <span style={{ fontSize: 11, color: "#dcfce7" }}>
                {new Date(notification.created_at).toLocaleString("sw-TZ")}
              </span>
            </div>
            <h4 style={{ margin: "9px 0 6px", color: "#ffffff", fontSize: 17 }}>
              {notification.title}
            </h4>
            <p style={{ margin: 0, color: "#f0fdf4", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
              {notification.body}
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <button
                type="button"
                onClick={() => void dismiss(notification.id)}
                disabled={busyId === notification.id}
                style={{
                  border: "1px solid rgba(255,255,255,.75)",
                  borderRadius: 999,
                  padding: "9px 14px",
                  background: "#ffffff",
                  color: "#087f45",
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: busyId === notification.id ? "wait" : "pointer",
                  opacity: busyId === notification.id ? .7 : 1,
                }}
              >
                {busyId === notification.id ? "INAONDOA..." : "NIMESOMA — ONDOA"}
              </button>
            </div>
          </article>
        ))}
      </div>
      {error ? <p role="alert" style={{ color: "#fca5a5", fontSize: 13, marginTop: 8 }}>{error}</p> : null}
    </section>
  );
}
