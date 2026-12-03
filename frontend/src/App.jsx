import React, { useState } from "react";
import { clearAuthSession, getStoredUser } from "./services/api";
import ProtectedRoute from "./components/ProtectedRoute";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import SalesReport from "./pages/SalesReport";
import SalesForecast from "./pages/SalesForecast";
import StockReport from "./pages/StockReport";
import ProductManagement from "./pages/ProductManagement";
import Reports from "./pages/Reports";

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [activeTab, setActiveTab] = useState("dashboard");

  function handleLogout() {
    clearAuthSession();
    setUser(null);
    setActiveTab("dashboard");
  }

  function renderPage() {
    switch (activeTab) {
      case "dashboard":
        return <Dashboard />;
      case "sales-report":
        return <SalesReport />;
      case "sales-forecast":
        return <SalesForecast />;
      case "stock-report":
        return <StockReport />;
      case "products":
        return <ProductManagement />;
      case "reports":
        return <Reports />;
      default:
        return <Dashboard />;
    }
  }

  return (
    <ProtectedRoute user={user} onAuthenticated={(u) => setUser(u)}>
      <div style={styles.appShell}>
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          user={user}
          onLogout={handleLogout}
        />
        <main style={styles.mainContent}>{renderPage()}</main>
      </div>
    </ProtectedRoute>
  );
}

const styles = {
  appShell: {
    display: "flex",
    minHeight: "100vh",
    background: "#f8fafc",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  mainContent: {
    flex: 1,
    padding: "28px",
    overflowY: "auto",
  },
};