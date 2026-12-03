import React, { useState } from "react";
import { apiRequest, setAuthSession } from "../services/api";

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const payload =
        mode === "login"
          ? { username, password }
          : { username, password, full_name: fullName };

      const data = await apiRequest(endpoint, {
        method: "POST",
        body: payload,
        auth: false,
      });

      setAuthSession(data.token, data.user);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <div style={styles.header}>
          <span style={styles.badge}>Retail Sales Intelligence</span>
          <h1 style={styles.title}>
            {mode === "login" ? "Sign In to Your Account" : "Create a New Account"}
          </h1>
          <p style={styles.subtitle}>
            Sales Forecasting, Stock Monitoring & Business Analytics
          </p>
        </div>

        <div style={styles.tabs}>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            style={{
              ...styles.tabBtn,
              ...(mode === "login" ? styles.activeTab : {}),
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            style={{
              ...styles.tabBtn,
              ...(mode === "register" ? styles.activeTab : {}),
            }}
          >
            Create Account
          </button>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          {mode === "register" && (
            <div style={styles.field}>
              <label style={styles.label}>Full Name (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Valeriana Onesmo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                style={styles.input}
              />
            </div>
          )}

          <div style={styles.field}>
            <label style={styles.label}>Username</label>
            <input
              type="text"
              required
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder={mode === "register" ? "At least 6 characters" : "Enter password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
            />
          </div>

          <button type="submit" disabled={loading} style={styles.submitBtn}>
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Sign In"
              : "Create Account & Continue"}
          </button>
        </form>

        {mode === "login" && (
          <p style={styles.hint}>
            Demo account: <strong>admin</strong> / <strong>password123</strong>
          </p>
        )}
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
    padding: "20px",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: "420px",
    background: "#ffffff",
    borderRadius: "14px",
    padding: "28px",
    boxShadow: "0 20px 45px rgba(0, 0, 0, 0.25)",
  },
  header: { marginBottom: "20px" },
  badge: {
    display: "inline-block",
    fontSize: "12px",
    fontWeight: 600,
    color: "#0f766e",
    background: "#ccfbf1",
    padding: "4px 10px",
    borderRadius: "999px",
    marginBottom: "10px",
  },
  title: { margin: "0 0 6px", fontSize: "22px", color: "#0f172a" },
  subtitle: { margin: 0, fontSize: "13px", color: "#64748b" },
  tabs: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "8px",
    background: "#f1f5f9",
    padding: "4px",
    borderRadius: "10px",
    marginBottom: "18px",
  },
  tabBtn: {
    border: "none",
    background: "transparent",
    padding: "9px",
    borderRadius: "8px",
    fontWeight: 600,
    cursor: "pointer",
    color: "#475569",
  },
  activeTab: {
    background: "#ffffff",
    color: "#0f172a",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
  },
  errorBox: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "10px 12px",
    borderRadius: "8px",
    fontSize: "13px",
    marginBottom: "14px",
  },
  form: { display: "flex", flexDirection: "column", gap: "14px" },
  field: { display: "flex", flexDirection: "column", gap: "6px" },
  label: { fontSize: "13px", fontWeight: 600, color: "#334155" },
  input: {
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    fontSize: "14px",
    outline: "none",
  },
  submitBtn: {
    marginTop: "6px",
    padding: "11px",
    borderRadius: "8px",
    border: "none",
    background: "#0f766e",
    color: "#ffffff",
    fontWeight: 600,
    fontSize: "14px",
    cursor: "pointer",
  },
  hint: {
    marginTop: "16px",
    marginBottom: 0,
    fontSize: "12px",
    color: "#64748b",
    textAlign: "center",
  },
};