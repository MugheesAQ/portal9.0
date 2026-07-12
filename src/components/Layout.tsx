import React from "react";
import { LogOut, LayoutDashboard, FileText, ClipboardList, Settings, Sparkles, Building2, Terminal } from "lucide-react";

interface LayoutProps {
  user: {
    id: string;
    role: "citizen" | "officer";
    name: string;
    department?: string;
  };
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function Layout({
  user,
  activeTab,
  setActiveTab,
  onLogout,
  children
}: LayoutProps) {
  const isCitizen = user.role === "citizen";

  // Get initial
  const initial = user.name ? user.name.charAt(0).toUpperCase() : "U";

  // Navigation Links definition based on role
  const navItems = isCitizen
    ? [
        { id: "dashboard", label: "Overview Portal", icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: "applications", label: "My Applications", icon: <FileText className="h-4 w-4" /> },
        { id: "complaints", label: "My Grievances", icon: <ClipboardList className="h-4 w-4" /> },
        { id: "assistant", label: "Mardan AI Assistant", icon: <Sparkles className="h-4 w-4 text-emerald-500 animate-pulse" /> }
      ]
    : [
        { id: "dashboard", label: "Grievance Redressal Board", icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: "applications", label: "Applications Audit", icon: <FileText className="h-4 w-4" /> },
        { id: "complaints", label: "Complaints Registry", icon: <ClipboardList className="h-4 w-4" /> },
        { id: "activity", label: "Activity Monitor", icon: <Terminal className="h-4 w-4" /> },
        { id: "telemetry", label: "Simulated Grafana Hub", icon: <Building2 className="h-4 w-4 text-cyan-400" /> }
      ];

  return (
    <div className="h-screen w-full bg-slate-50 text-slate-900 font-sans flex flex-col overflow-hidden">
      
      {/* Top Navigation Bar */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-700 rounded-lg flex items-center justify-center text-white font-bold text-xl">
            {isCitizen ? "M" : "D"}
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight text-slate-800">
              {isCitizen ? "Mardan Citizen Portal" : "District Administration Board"}
            </h1>
            <p className="text-[10px] text-emerald-600 font-semibold tracking-wider uppercase">
              {isCitizen ? "Digital Khyber Pakhtunkhwa" : "Officer Command Console"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden sm:flex items-center gap-2 text-sm font-medium text-slate-600">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            System Operational
          </div>
          <div className="hidden sm:block h-8 w-[1px] bg-slate-200"></div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-slate-800">{user.name}</p>
              <p className="text-xs text-slate-500 italic">ID: {user.id}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-500 font-bold">
              {initial}
            </div>
            {/* Logout Button */}
            <button
              onClick={onLogout}
              className="ml-2 p-2 rounded-lg transition-all flex items-center gap-1.5 text-xs font-mono text-slate-500 hover:bg-slate-100 hover:text-red-600"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Navigation */}
        <nav className="w-64 bg-white border-r border-slate-200 p-6 flex flex-col gap-2 shrink-0 overflow-y-auto">
          {navItems.map(item => {
            const isActive = activeTab === item.id;
            const activeClass = "bg-emerald-50 text-emerald-700 font-semibold";
            const hoverClass = "hover:bg-slate-50 text-slate-600";
            const idleClass = "text-slate-600";

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all text-left ${
                  isActive ? activeClass : `${idleClass} ${hoverClass}`
                }`}
              >
                <div className="w-5 h-5 opacity-80 flex items-center justify-center">{item.icon}</div>
                {item.label}
              </button>
            );
          })}
          
          <div className="mt-auto pt-4">
            <div className="p-4 bg-slate-900 rounded-xl text-white">
              <p className="text-xs font-bold text-emerald-400 mb-1">Tenancy Session</p>
              <p className="text-sm font-bold mb-2 uppercase">{user.role} Portal Active</p>
              {user.department && (
                <p className="text-[10px] text-slate-300 truncate mb-2">{user.department}</p>
              )}
              <button className="w-full py-2 bg-white/10 hover:bg-white/20 text-xs rounded-md transition-colors font-mono mt-2">exp 2027-12-31</button>
            </div>
          </div>
        </nav>

        {/* Main Dashboard Area */}
        <main className="flex-1 p-8 flex flex-col gap-6 bg-slate-50 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Footer Bar */}
      <footer className="h-10 bg-slate-900 flex items-center justify-between px-8 text-[10px] text-slate-400 shrink-0">
        <div>© 2027 Government of Khyber Pakhtunkhwa • Mardan District E-Governance Board</div>
        <div className="flex gap-4">
          <span>Demo Year 2027</span>
          <span>All Rights Reserved</span>
          <span className="text-emerald-500">● Citizen Support: 0937-123456</span>
        </div>
      </footer>
    </div>
  );
}
