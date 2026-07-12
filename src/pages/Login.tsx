import React, { useState } from "react";
import { ShieldCheck, UserCheck, Key, Lock, Sparkles, LogIn } from "lucide-react";

interface LoginProps {
  onLoginSuccess: (user: any, token: string) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [activeTab, setActiveTab] = useState<"citizen" | "officer">("citizen");
  
  // Form fields
  const [cnic, setCnic] = useState("");
  const [password, setPassword] = useState("");
  const [govId, setGovId] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Switch tabs and clear fields
  const handleTabChange = (tab: "citizen" | "officer") => {
    setActiveTab(tab);
    setCnic("");
    setPassword("");
    setGovId("");
    setError(null);
  };

  // Autofill demo credentials
  const autofillDemo = () => {
    if (activeTab === "citizen") {
      setCnic("11111-2222222-3");
      setPassword("citizenPassword2027");
    } else {
      setGovId("DESC-MARDAN-001");
      setPassword("adminPassword2027");
    }
    setError(null);
  };

  // Login submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const isCitizen = activeTab === "citizen";
    const endpoint = isCitizen ? "/api/auth/citizen/login" : "/api/auth/officer/login";
    const payload = isCitizen
      ? { cnic, password }
      : { govId, password };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      // Store in localStorage
      const tokenKey = isCitizen ? "desc_token_citizen" : "desc_token_officer";
      localStorage.setItem(tokenKey, data.token);

      // Trigger login callback
      onLoginSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-slate-50">
      
      {/* Animated Gradient Background */}
      <div 
        className="absolute inset-0 opacity-40 mix-blend-color-dodge transition-all"
        style={{
          background: "radial-gradient(circle at 30% 20%, #10b981 0%, transparent 40%), radial-gradient(circle at 70% 80%, #0891b2 0%, #1e1b4b 100%)",
          animation: "pulse 8s ease-in-out infinite"
        }}
      />

      <div className="relative w-full max-w-md z-10">
        
        {/* Logo / Header Branding */}
        <div className="text-center mb-6 space-y-2">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-white border border-slate-200 shadow-sm text-emerald-600">
            <ShieldCheck className="h-8 w-8 animate-pulse" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-800 font-sans">
              DESC Mardan Citizen Portal
            </h1>
            <p className="text-xs text-slate-400 font-mono">
              KP Local E-Governance System • Year 2027 Demo
            </p>
          </div>
        </div>

        {/* Login Card Container */}
        <div className="bg-white backdrop-blur-xl border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-lg relative overflow-hidden">
          
          {/* Tab Pill Switcher */}
          <div className="relative bg-slate-50 p-1 rounded-xl border border-slate-200 mb-6 flex">
            {/* Sliding Highlight */}
            <div 
              className={`absolute top-1 bottom-1 rounded-lg transition-all duration-300 shadow-lg ${
                activeTab === "citizen" 
                  ? "left-1 w-[48%] bg-emerald-100 border border-emerald-200" 
                  : "left-[51%] w-[48%] bg-emerald-100 border border-emerald-200"
              }`}
            />
            
            <button
              onClick={() => handleTabChange("citizen")}
              className={`flex-1 text-center py-2 text-xs font-mono font-bold uppercase rounded-lg relative z-10 transition-colors flex items-center justify-center gap-1.5 ${
                activeTab === "citizen" ? "text-emerald-600" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Citizen Auth
            </button>
            
            <button
              onClick={() => handleTabChange("officer")}
              className={`flex-1 text-center py-2 text-xs font-mono font-bold uppercase rounded-lg relative z-10 transition-colors flex items-center justify-center gap-1.5 ${
                activeTab === "officer" ? "text-emerald-600" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Officer Board
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* CNIC (For Citizen) */}
            {activeTab === "citizen" ? (
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono font-bold uppercase text-emerald-600 tracking-wider block">
                  Citizen CNIC Number (Format: 11111-2222222-3)
                </label>
                <div className="relative">
                  <UserCheck className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="11111-2222222-3"
                    value={cnic}
                    onChange={(e) => setCnic(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 rounded-xl py-2.5 pl-10 pr-4 text-slate-800 placeholder-slate-600 text-sm font-mono tracking-widest focus:outline-none focus:ring-1 focus:ring-emerald-500/20 transition-all"
                  />
                </div>
              </div>
            ) : (
              /* Gov ID (For Officer) */
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono font-bold uppercase text-emerald-600 tracking-wider block">
                  Official Gov-ID Code (Format: DESC-XXXX-XXX)
                </label>
                <div className="relative">
                  <Key className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="DESC-MARDAN-001"
                    value={govId}
                    onChange={(e) => setGovId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 rounded-xl py-2.5 pl-10 pr-4 text-slate-800 placeholder-slate-600 text-sm font-mono tracking-widest focus:outline-none focus:ring-1 focus:ring-emerald-500/20 transition-all"
                  />
                </div>
              </div>
            )}

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-mono font-bold uppercase text-slate-400 tracking-wider flex justify-between">
                <span>Security Password</span>
                <span className="text-[10px] text-amber-500 font-semibold lowercase">Demo Pinned 2027</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="password"
                  required
                  placeholder="•••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-slate-300 rounded-xl py-2.5 pl-10 pr-4 text-slate-800 placeholder-slate-600 text-sm focus:outline-none focus:ring-1 focus:ring-slate-800 transition-all"
                />
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-950/40 border border-red-500/30 rounded-xl p-3 text-xs text-red-400 font-mono">
                {error}
              </div>
            )}

            {/* Autofill Button */}
            <button
              type="button"
              onClick={autofillDemo}
              className="w-full bg-slate-50/60 hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl py-2 px-4 text-xs font-mono font-bold text-slate-400 hover:text-slate-700 transition-all flex items-center justify-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Autofill 2027 Demo Credentials
            </button>

            {/* Submit Action Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-2.5 rounded-xl text-sm font-bold tracking-wide text-white transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === "citizen"
                  ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/10"
                  : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/10"
              } ${loading ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <LogIn className="h-4 w-4" />
              {loading ? "Verifying Token..." : `Sign In to ${activeTab === "citizen" ? "Mardan Portal" : "Officer Board"}`}
            </button>

          </form>

        </div>

        {/* Footnote information */}
        <p className="text-[10px] text-center font-mono text-slate-400 mt-4">
          Secured with multi-tenant base64 audit trails. Secure access only.
        </p>

      </div>
    </div>
  );
}
