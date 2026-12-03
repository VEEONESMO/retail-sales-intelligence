import React, { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

export default function Reports() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/reports/summary")
      .then((data) => setRows(data.by_product || []))
      .catch((err) => setError(err.message));
  }, []);

  function exportCsv() {
    const header = ["SKU", "Product", "Category", "Total Units Sold", "Total Revenue (TZS)"];
    const lines = [
      header.join(","),
      ...rows.map((r) =>
        [
          `"${r.sku}"`,
          `"${r.name}"`,
          `"${r.category}"`,
          r.total_units_sold,
          r.total_revenue,
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "business_sales_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div style={styles.header}>
        <h2 style={styles.heading}>Business Reports</h2>
        <button onClick={exportCsv} style={styles.btn}>
          Export CSV Report
        </button>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.card}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>SKU</th>
              <th style={styles.th}>Product</th>
              <th style={styles.th}>Category</th>
              <th style={styles.th}>Units Sold</th>
              <th style={styles.th}>Total Revenue (TZS)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td style={styles.td}>{r.sku}</td>
                <td style={styles.td}>
                  <strong>{r.name}</strong>
                </td>
                <td style={styles.td}>{r.category}</td>
                <td style={styles.td}>{Number(r.total_units_sold).toLocaleString()}</td>
                <td style={styles.td}>{Number(r.total_revenue).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const styles = {
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "18px",
    flexWrap: "wrap",
    gap: "10px",
  },
  heading: { margin: 0, fontSize: "22px", color: "#0f172a" },
  btn: {
    padding: "10px 16px",
    borderRadius: "8px",
    border: "none",
    background: "#0f766e",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  error: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "10px 14px",
    borderRadius: "8px",
    marginBottom: "14px",
  },
  card: {
    background: "#ffffff",
    borderRadius: "12px",
    padding: "18px",
    border: "1px solid #e2e8f0",
  },
  table: { width: "100%", borderCollapse: "collapse", fontSize: "14px" },
  th: {
    textAlign: "left",
    padding: "10px 12px",
    borderBottom: "2px solid #e2e8f0",
    color: "#475569",
  },
  td: { padding: "10px 12px", borderBottom: "1px solid #f1f5f9", color: "#0f172a" },
};