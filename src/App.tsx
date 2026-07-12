import React, { useState, useEffect } from "react";
import Login from "./pages/Login";
import CitizenDashboard from "./pages/CitizenDashboard";
import OfficerDashboard from "./pages/OfficerDashboard";
import Layout from "./components/Layout";

export default function App() {
  const [user, setUser] = useState<{
    id: string;
    role: "citizen" | "officer";
    name: string;
    department?: string;
  } | null>(null);

  const [token, setToken] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("dashboard");

  // Local Base64 Token Decoder
  const decodeToken = (t: string) => {
    try {
      return JSON.parse(atob(t));
    } catch (e) {
      return null;
    }
  };

  // Restore session from localStorage on mount
  useEffect(() => {
    // Check Citizen token first
    const citizenToken = localStorage.getItem("desc_token_citizen");
    if (citizenToken) {
      const decoded = decodeToken(citizenToken);
      if (decoded && decoded.role === "citizen") {
        setUser(decoded);
        setToken(citizenToken);
        setActiveTab("dashboard");
        return;
      }
    }

    // Check Officer token
    const officerToken = localStorage.getItem("desc_token_officer");
    if (officerToken) {
      const decoded = decodeToken(officerToken);
      if (decoded && decoded.role === "officer") {
        setUser(decoded);
        setToken(officerToken);
        setActiveTab("dashboard");
        return;
      }
    }
  }, []);

  // Set the body attribute for tenant switching CSS rules
  useEffect(() => {
    if (user) {
      document.body.setAttribute("data-tenant", user.role);
    } else {
      document.body.setAttribute("data-tenant", "login");
    }
  }, [user]);

  // Login handler
  const handleLoginSuccess = (loggedInUser: any, userToken: string) => {
    setUser(loggedInUser);
    setToken(userToken);
    setActiveTab("dashboard");
  };

  // Logout handler
  const handleLogout = () => {
    if (user) {
      const tokenKey = user.role === "citizen" ? "desc_token_citizen" : "desc_token_officer";
      localStorage.removeItem(tokenKey);
    }
    setUser(null);
    setToken(null);
    setActiveTab("dashboard");
  };

  // Main render switch
  if (!user || !token) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <Layout
      user={user}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      onLogout={handleLogout}
    >
      {user.role === "citizen" ? (
        <CitizenDashboard
          token={token}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      ) : (
        <OfficerDashboard
          token={token}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      )}
    </Layout>
  );
}
