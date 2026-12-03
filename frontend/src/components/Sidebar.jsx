import React from "react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "sales-report", label: "Sales Report" },
  { id: "sales-forecast", label: "Sales Forecast" },
  { id: "stock-report", label: "Stock Report" },
  { id: "products", label: "Product Management" },
  { id: "reports", label: "Reports" },
];

export default function Sidebar({ activeTab, onSelectTab, user, onLogout }) {
  return (
    <aside style={styles.sidebar}>
      <div>
        <div style={styles.brand}>
          <div style={styles.logoDot} />
          <div>
            <div style={styles.brandTitle}>Retail Intel</div>
            <div style={styles.brandSub}>Forecast & Stock</div>
          </div>
        </div>

        <nav style={styles.nav}>
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                style={{
                  ...styles.navItem,
                  ...(active ? styles.navItemActive : {}),
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div style={styles.footer}>
        <div style={styles.userBox}>
          <div style={styles.userName}>{user?.full_name || user?.username}</div>
          <div style={styles.userRole}>@{user?.username}</div>
        </div>
        <button onClick={onLogout} style={styles.logoutBtn}>
          Logout
        </button>
      </div>
    </aside>
  );
}

const styles = {
  sidebar: {
    width: "240px",
    minHeight: "100vh",
    background: "#0f172a",
    color: "#f8fafc",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    padding: "20px 16px",
    boxSizing: "border-box",
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    paddingBottom: "20px",
    borderBottom: "1px solid #1e293b",
    marginBottom: "18px",
  },
  logoDot: {
    width: "12px",
    height: "12px",
    borderRadius: "50%",
    background: "#14b8a6",
  },
  brandTitle: { fontWeight: 700, fontSize: "16px" },
  brandSub: { fontSize: "12px", color: "#94a3b8" },
  nav: { display: "flex", flexDirection: "column", gap: "6px" },
  navItem: {
    textAlign: "left",
    padding: "10px 12px",
    borderRadius: "8px",
    border: "none",
    background: "transparent",
    color: "#cbd5e1",
    fontSize: "14px",
    fontWeight: 500,
    cursor: "pointer",
  },
  navItemActive: {
    background: "#0f766e",
    color: "#ffffff",
    fontWeight: 600,
  },
  footer: {
    borderTop: "1px solid #1e293b",
    paddingTop: "14px",
  },
  userBox: { marginBottom: "10px" },
  userName: { fontSize: "14px", fontWeight: 600 },
  userRole: { fontSize: "12px", color: "#94a3b8" },
  logoutBtn: {
    width: "100%",
    padding: "8px 12px",
    borderRadius: "8px",
    border: "1px solid #334155",
    background: "#1e293b",
    color: "#f8fafc",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: 600,
  },
};