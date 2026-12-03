import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { apiRequest } from "../services/api";

export default function SalesForecast() {
  const [products, setProducts] = useState([]);
  const [storeId, setStoreId] = useState(1);
  const [productId, setProductId] = useState("");
  const [days, setDays] = useState(7);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/products")
      .then((data) => {
        const list = data.products || [];
        setProducts(list);
        if (list.length > 0) setProductId(list[0].id);
      })
      .catch((err) => setError(err.message));
  }, []);

  async function handlePredict(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const payload = {
        store_id: Number(storeId),
        days: Number(days),
        ...(productId ? { product_id: Number(productId) } : { item_code: 1 }),
      };
      const data = await apiRequest("/forecast", {
        method: "POST",
        body: payload,
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h2 style={styles.heading}>Sales Forecast</h2>

      <form onSubmit={handlePredict} style={styles.formBar}>
        <div style={styles.field}>
          <label style={styles.label}>Store (1–10)</label>
          <select
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            style={styles.input}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
              <option key={s} value={s}>
                Store {s}
              </option>
            ))}
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Product / Item</label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            style={styles.input}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Item {p.item_code})
              </option>
            ))}
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Forecast Days</label>
          <select
            value={days}
            onChange={(e) => setDays(e.target.value)}
            style={styles.input}
          >
            <option value={7}>Next 7 Days</option>
            <option value={14}>Next 14 Days</option>
            <option value={30}>Next 30 Days</option>
          </select>
        </div>

        <button type="submit" disabled={loading} style={styles.btn}>
          {loading ? "Predicting..." : "Run Forecast"}
        </button>
      </form>

      {error && <div style={styles.error}>{error}</div>}

      {result && (
        <>
          <div style={styles.summaryBanner}>
            <div>
              <strong>{result.product_name}</strong> — Store {result.store_id}
            </div>
            <div>
              Total Forecast: <strong>{result.total_predicted_units} units</strong>{" "}
              ({result.model_name})
            </div>
          </div>

          <div style={styles.card}>
            <h3 style={styles.subHeading}>Predicted Daily Demand</h3>
            <div style={{ width: "100%", height: 280 }}>
              <ResponsiveContainer>
                <LineChart data={result.forecasts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="predicted_sales"
                    stroke="#0f766e"
                    strokeWidth={2.5}
                    name="Predicted Units"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={styles.card}>
            <h3 style={styles.subHeading}>Forecast Schedule</h3>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Date</th>
                  <th style={styles.th}>Store</th>
                  <th style={styles.th}>Product</th>
                  <th style={styles.th}>Predicted Sales</th>
                </tr>
              </thead>
              <tbody>
                {result.forecasts.map((row) => (
                  <tr key={row.date}>
                    <td style={styles.td}>{row.date}</td>
                    <td style={styles.td}>Store {row.store_id}</td>
                    <td style={styles.td}>{result.product_name}</td>
                    <td style={styles.td}>
                      <strong>{row.predicted_sales} units</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

const styles = {
  heading: { margin: "0 0 18px", fontSize: "22px", color: "#0f172a" },
  subHeading: { margin: "0 0 12px", fontSize: "15px", color: "#1e293b" },
  formBar: {
    display: "flex",
    flexWrap: "wrap",
    gap: "14px",
    alignItems: "flex-end",
    background: "#ffffff",
    padding: "16px",
    borderRadius: "12px",
    border: "1px solid #e2e8f0",
    marginBottom: "18px",
  },
  field: { display: "flex", flexDirection: "column", gap: "6px", minWidth: "180px" },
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
  error: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "10px 14px",
    borderRadius: "8px",
    marginBottom: "16px",
  },
  summaryBanner: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "10px",
    background: "#f0fdfa",
    border: "1px solid #99f6e4",
    color: "#0f766e",
    padding: "12px 16px",
    borderRadius: "10px",
    marginBottom: "18px",
    fontSize: "14px",
  },
  card: {
    background: "#ffffff",
    borderRadius: "12px",
    padding: "18px",
    border: "1px solid #e2e8f0",
    marginBottom: "18px",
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