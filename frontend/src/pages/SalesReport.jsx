import React, { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

export default function SalesReport() {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [storeId, setStoreId] = useState(1);
  const [quantitySold, setQuantitySold] = useState(5);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadSales() {
    try {
      const [salesRes, prodRes] = await Promise.all([
        apiRequest("/sales/history"),
        apiRequest("/products"),
      ]);
      setSales(salesRes.sales || []);
      const list = prodRes.products || [];
      setProducts(list);
      if (list.length > 0 && !productId) setProductId(list[0].id);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadSales();
  }, []);

  async function handleAddSale(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      await apiRequest("/sales", {
        method: "POST",
        body: {
          product_id: Number(productId),
          store_id: Number(storeId),
          quantity_sold: Number(quantitySold),
        },
      });
      setMessage("Sale recorded and inventory updated.");
      await loadSales();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h2 style={styles.heading}>Historical Sales Analysis & Entry</h2>

      <form onSubmit={handleAddSale} style={styles.formBar}>
        <div style={styles.field}>
          <label style={styles.label}>Product</label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            style={styles.input}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Store</label>
          <select
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            style={styles.input}
          >
            {[1, 2, 3, 4, 5].map((s) => (
              <option key={s} value={s}>
                Store {s}
              </option>
            ))}
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Quantity Sold</label>
          <input
            type="number"
            min={1}
            value={quantitySold}
            onChange={(e) => setQuantitySold(e.target.value)}
            style={styles.input}
          />
        </div>

        <button type="submit" style={styles.btn}>
          Record Sale
        </button>
      </form>

      {message && <div style={styles.success}>{message}</div>}
      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.card}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Date</th>
              <th style={styles.th}>Store</th>
              <th style={styles.th}>SKU</th>
              <th style={styles.th}>Product</th>
              <th style={styles.th}>Units Sold</th>
              <th style={styles.th}>Revenue (TZS)</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((row) => (
              <tr key={row.id}>
                <td style={styles.td}>{row.date}</td>
                <td style={styles.td}>Store {row.store_id}</td>
                <td style={styles.td}>{row.sku}</td>
                <td style={styles.td}>{row.product_name}</td>
                <td style={styles.td}>{row.quantity_sold}</td>
                <td style={styles.td}>{Number(row.revenue).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const styles = {
  heading: { margin: "0 0 18px", fontSize: "22px", color: "#0f172a" },
  formBar: {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    alignItems: "flex-end",
    background: "#ffffff",
    padding: "16px",
    borderRadius: "12px",
    border: "1px solid #e2e8f0",
    marginBottom: "16px",
  },
  field: { display: "flex", flexDirection: "column", gap: "6px", minWidth: "150px" },
  label: { fontSize: "12px", fontWeight: 600, color: "#475569" },
  input: {
    padding: "9px 12px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    fontSize: "14px",
    background: "#fff",
  },
  btn: {
    padding: "10px 16px",
    borderRadius: "8px",
    border: "none",
    background: "#0f766e",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  success: {
    background: "#dcfce7",
    color: "#166534",
    padding: "10px 14px",
    borderRadius: "8px",
    marginBottom: "14px",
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