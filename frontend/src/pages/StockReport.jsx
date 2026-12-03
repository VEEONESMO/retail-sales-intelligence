import React, { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

export default function StockReport() {
  const [stockRows, setStockRows] = useState([]);
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [storeId, setStoreId] = useState(1);
  const [movementType, setMovementType] = useState("purchase");
  const [quantity, setQuantity] = useState(10);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadData() {
    try {
      const [stockRes, prodRes] = await Promise.all([
        apiRequest("/stock"),
        apiRequest("/products"),
      ]);
      setStockRows(stockRes.stock || []);
      const prods = prodRes.products || [];
      setProducts(prods);
      if (prods.length > 0 && !productId) {
        setProductId(prods[0].id);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleMovement(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      await apiRequest("/stock/movement", {
        method: "POST",
        body: {
          product_id: Number(productId),
          store_id: Number(storeId),
          movement_type: movementType,
          quantity: Number(quantity),
        },
      });
      setMessage("Stock updated and closing balance recalculated.");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h2 style={styles.heading}>Stock Report & Inventory Monitoring</h2>

      <form onSubmit={handleMovement} style={styles.formBar}>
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
          <label style={styles.label}>Movement Type</label>
          <select
            value={movementType}
            onChange={(e) => setMovementType(e.target.value)}
            style={styles.input}
          >
            <option value="purchase">Purchase (+ Purchased)</option>
            <option value="sale">Sale (+ Sold)</option>
            <option value="opening">Opening Adjustment (+ Opening)</option>
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Quantity</label>
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            style={styles.input}
          />
        </div>

        <button type="submit" style={styles.btn}>
          Update Stock
        </button>
      </form>

      {message && <div style={styles.success}>{message}</div>}
      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.card}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Product</th>
              <th style={styles.th}>Store</th>
              <th style={styles.th}>Opening</th>
              <th style={styles.th}>Purchased</th>
              <th style={styles.th}>Sold</th>
              <th style={styles.th}>Closing</th>
              <th style={styles.th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {stockRows.map((row) => (
              <tr key={row.id}>
                <td style={styles.td}>{row.product_name}</td>
                <td style={styles.td}>Store {row.store_id}</td>
                <td style={styles.td}>{row.opening_stock}</td>
                <td style={styles.td}>{row.purchased_stock}</td>
                <td style={styles.td}>{row.sold_stock}</td>
                <td style={styles.td}>
                  <strong>{row.closing_stock}</strong>
                </td>
                <td style={styles.td}>
                  <span
                    style={{
                      ...styles.badge,
                      background: row.status === "Low Stock" ? "#fee2e2" : "#dcfce7",
                      color: row.status === "Low Stock" ? "#991b1b" : "#166534",
                    }}
                  >
                    {row.status}
                  </span>
                </td>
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
  badge: { padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: 600 },
};