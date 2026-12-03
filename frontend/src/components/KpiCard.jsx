import React from "react";

export default function KpiCard({ title, value, subtitle, accent = "#0f766e" }) {
  return (
    <div style={{ ...styles.card, borderTop: `4px solid ${accent}` }}>
      <div style={styles.title}>{title}</div>
      <div style={styles.value}>{value}</div>
      {subtitle && <div style={styles.subtitle}>{subtitle}</div>}
    </div>
  );
}

const styles = {
  card: {
    background: "#ffffff",
    borderRadius: "12px",
    padding: "18px",
    boxShadow: "0 1px 3px rgba(15, 23, 42, 0.08)",
    border: "1px solid #e2e8f0",
  },
  title: { fontSize: "13px", color: "#64748b", fontWeight: 600, marginBottom: "6px" },
  value: { fontSize: "24px", fontWeight: 700, color: "#0f172a" },
  subtitle: { fontSize: "12px", color: "#94a3b8", marginTop: "4px" },
};