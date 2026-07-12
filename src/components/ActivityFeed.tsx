import React from "react";
import { ActivityLog } from "../types";
import { LogIn, FileText, ClipboardList, Star, ShieldAlert, Cpu, Calendar } from "lucide-react";

interface ActivityFeedProps {
  logs: ActivityLog[];
  filterType?: "all" | "applications" | "complaints" | "logins" | "feedback" | "system";
  onFilterChange?: (filter: "all" | "applications" | "complaints" | "logins" | "feedback" | "system") => void;
  showFilters?: boolean;
}

export default function ActivityFeed({
  logs,
  filterType = "all",
  onFilterChange,
  showFilters = false
}: ActivityFeedProps) {

  const filteredLogs = filterType === "all"
    ? logs
    : logs.filter(log => log.type === filterType);

  const getLogIcon = (type: string) => {
    switch (type) {
      case "logins":
        return <LogIn className="h-4 w-4 text-emerald-500" />;
      case "applications":
        return <FileText className="h-4 w-4 text-blue-500" />;
      case "complaints":
        return <ClipboardList className="h-4 w-4 text-amber-500" />;
      case "feedback":
        return <Star className="h-4 w-4 text-purple-500" fill="currentColor" />;
      case "system":
        return <ShieldAlert className="h-4 w-4 text-red-500" />;
      default:
        return <Cpu className="h-4 w-4 text-slate-500" />;
    }
  };

  const getLogTypeBadge = (type: string) => {
    const styles: Record<string, string> = {
      logins: "bg-emerald-50 text-emerald-700 border-emerald-100",
      applications: "bg-blue-50 text-blue-700 border-blue-100",
      complaints: "bg-amber-50 text-amber-700 border-amber-100",
      feedback: "bg-purple-50 text-purple-700 border-purple-100",
      system: "bg-red-50 text-red-700 border-red-100",
    };

    return (
      <span className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded border ${styles[type] || "bg-slate-50 text-slate-600 border-slate-100"}`}>
        {type}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {showFilters && onFilterChange && (
        <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100">
          {(["all", "applications", "complaints", "logins", "feedback"] as const).map(f => (
            <button
              key={f}
              onClick={() => onFilterChange(f)}
              className={`px-3 py-1 text-xs font-mono rounded-full border transition-all ${
                filterType === f
                  ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>
      )}

      {filteredLogs.length === 0 ? (
        <div className="text-center py-8 text-slate-400 text-sm font-mono border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
          No records found matching this activity filter.
        </div>
      ) : (
        <div className="relative border-l-2 border-slate-100 pl-4 space-y-4 ml-3">
          {filteredLogs.map(log => (
            <div key={log.id} className="relative group">
              {/* Icon Marker */}
              <div className="absolute -left-[27px] top-1 bg-white p-1 rounded-full border border-slate-200 shadow-xs group-hover:scale-110 transition-transform">
                {getLogIcon(log.type)}
              </div>

              {/* Log Contents */}
              <div className="bg-white p-3 rounded-lg border border-slate-200 hover:border-emerald-300 transition-all shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-800">{log.actor}</span>
                    <span className="text-slate-400 text-[10px] font-mono">({log.role})</span>
                    <span className="text-slate-900 font-medium text-xs">• {log.action}</span>
                  </div>
                  <p className="text-xs text-slate-600">{log.detail}</p>
                </div>

                <div className="flex sm:flex-col items-start sm:items-end justify-between sm:justify-start shrink-0 gap-2">
                  {getLogTypeBadge(log.type)}
                  <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
