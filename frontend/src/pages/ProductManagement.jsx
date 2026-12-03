import React, { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

export default function ProductManagement() {
  const [products, setProducts] = useState([]);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [itemCode, setItemCode] = useState(1);
  const [category, setCategory] = useState("General");
  const [unitPrice, setUnitPrice] = useState(10000);
  const [reorderLevel, setReorderLevel] = useState(15);
  const [openingStock, setOpeningStock] = useState(50);
  const [storeId, setStoreId] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadProducts() {
    try {
      const data = await apiRequest("/products");
      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  async function handleCreateProduct(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      await apiRequest("/products", {
        method: "POST",
        body: {
          sku,
          name,
          item_code: Number(itemCode),
          category,
          unit_price: Number(unitPrice),
          reorder_level: Number(reorderLevel),
          opening_stock: Number(openingStock),
          store_id: Number(storeId),
        },
      });
      setSku("");
      setName("");
      setMessage("Product added and initial inventory created.");
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h2 style={styles.heading}>Product Management</h2>

      <form onSubmit={handleCreateProduct} style={styles.formCard}>
        <h3 style={styles.subHeading}>Add New Product</h3>
        <div style={styles.grid}>
          <div style={styles.field}>
            <label style={styles.label}>SKU</label>
            <input
              type="text"
              required
              placeholder="e.g. SKU-005"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Product Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Item 5 - Beverages"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>ML Item Code (1–50)</label>
            <input
              type="number"
              min={1}
              max={50}
              value={itemCode}
              onChange={(e) => setItemCode(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Unit Price (TZS)</label>
            <input
              type="number"
              min={0}
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Reorder Level</label>
            <input
              type="number"
              min={0}
              value={reorderLevel}
              onChange={(e) => setReorderLevel(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Initial Store</label>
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
            <label style={styles.label}>Opening Stock</label>
            <input
              type="number"
              min={0}
              value={openingStock}
              onChange={(e) => setOpeningStock(e.target.value)}
              style={styles.input}
            />
          </div>
        </div>

        <button type="submit" style={styles.btn}>
          Save Product
        </button>
      </form>

      {message && <div style={styles.success}>{message}</div>}
      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.card}>
        <h3 style={styles.subHeading}>Catalog ({products.length} products)</h3>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>SKU</th>
              <th style={styles.th}>Name</th>
              <th style={styles.th}>Item Code</th>
              <th style={styles.th}>Category</th>
              <th style={styles.th}>Unit Price</th>
              <th style={styles.th}>Reorder Level</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td style={styles.td}>{p.sku}</td>
                <td style={styles.td}>
                  <strong>{p.name}</strong>
                </td>
                <td style={styles.td}>Item {p.item_code}</td>
                <td style={styles.td}>{p.category}</td>
                <td style={styles.td}>{Number(p.unit_price).toLocaleString()} TZS</td>
                <td style={styles.td}>{p.reorder_level}</td>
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
  subHeading: { margin: "0 0 14px", fontSize: "15px", color: "#1e293b" },
  formCard: {
    background: "#ffffff",
    padding: "18px",
    borderRadius: "12px",
    border: "1px solid #e2e8f0",
    marginBottom: "18px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "12px",
    marginBottom: "14px",
  },
  field: { display: "flex", flexDirection: "column", gap: "6px" },
  label: { fontSize: "12px", fontWeight: 600, color: "#475569" },
  input: {
    padding: "9px 12px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    fontSize: "14px",
    background: "#fff",
  },
  btn: {
    padding: "10px 18px",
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