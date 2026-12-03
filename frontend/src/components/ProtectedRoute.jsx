// frontend/src/components/ProtectedRoute.jsx
import React from "react";
import AuthPage from "../pages/AuthPage";

export default function ProtectedRoute({ user, onAuthenticated, children }) {
  if (!user) {
    return <AuthPage onAuthenticated={onAuthenticated} />;
  }
  return children;
}