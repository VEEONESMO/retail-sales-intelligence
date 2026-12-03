import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { apiRequest } from "../services/api";
import KpiCard from "../components/KpiCard";

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/dashboard/summary")
      .then((data) => setSummary(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading business overview...</p>;
  if (error) return <p style={{ color: "#b91c1c" }}>Error: {error}</p>;
  if (!summary) return null;

  return (
    <div>
      <div style={styles.header}>
        <h2 style={styles.heading}>Business Overview</h2>
        <span style={styles.modelPill}>Active ML Model: {summary.model_name}</span>
      </div>

      <div style={styles.kpiGrid}>
        <KpiCard
          title="Total Units Sold"
          value={summary.total_units_sold.toLocaleString()}
          subtitle="Across all stores"
          accent="#0f766e"
        />
        <KpiCard
          title="Total Revenue"
          value={`TZS ${summary.total_revenue.toLocaleString()}`}
          subtitle="Cumulative sales value"
          accent="#2563eb"
        />
        <KpiCard
          title="Active Products"
          value={summary.total_products}
          subtitle="Tracked SKUs in catalog"
          accent="#7c3aed"
        />
        <KpiCard
          title="Low Stock Alerts"
          value={summary.low_stock_count}
          subtitle="At or below reorder level"
          accent={summary.low_stock_count > 0 ? "#dc2626" : "#16a34a"}
        />
      </div>

      <div style={styles.chartsGrid}>
        <div style={styles.chartCard}>
          <h3 style={styles.chartTitle}>Daily Sales Trend (Units)</h3>
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <AreaChart data={summary.daily_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="units_sold"
                  stroke="#0f766e"
                  fill="#99f6e4"
                  name="Units Sold"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={styles.chartCard}>
          <h3 style={styles.chartTitle}>Daily Revenue (TZS)</h3>
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={summary.daily_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#2563eb" radius={[6, 6, 0, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
    flexWrap: "wrap",
    gap: "10px",
  },
  heading: { margin: 0, fontSize: "22px", color: "#0f172a" },
  modelPill: {
    background: "#f0fdfa",
    color: "#0f766e",
    border: "1px solid #99f6e4",
    padding: "6px 12px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: 600,
  },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "16px",
    marginBottom: "24px",
  },
  chartsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
    gap: "20px",
  },
  chartCard: {
    background: "#ffffff",
    borderRadius: "12px",
    padding: "18px",
    border: "1px solid #e2e8f0",
    boxShadow: "0 1px 3px rgba(15, 23, 42, 0.08)",
  },
  chartTitle: { margin: "0 0 14px", fontSize: "15px", color: "#1e293b" },
};