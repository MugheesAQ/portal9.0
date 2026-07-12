import React, { useState, useEffect } from "react";
import { Application, Complaint, ActivityLog, Feedback } from "../types";
import StatNum from "../components/StatNum";
import ActivityFeed from "../components/ActivityFeed";
import ChaosDemoPanel from "../components/ChaosDemoPanel";
import { 
  FileText, ClipboardList, CheckCircle2, Clock, AlertCircle, XCircle, ChevronRight,
  ShieldCheck, RefreshCw, BarChart3, HelpCircle, User, Calendar, Terminal, ShieldAlert,
  Send, Server, Star
} from "lucide-react";

interface OfficerDashboardProps {
  token: string;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function OfficerDashboard({ token, activeTab, setActiveTab }: OfficerDashboardProps) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [allActivity, setAllActivity] = useState<ActivityLog[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activityFilter, setActivityFilter] = useState<any>("all");

  // Detail Modal & Action State
  const [selectedCase, setSelectedCase] = useState<any | null>(null);
  const [remarks, setRemarks] = useState("");
  const [assignedDept, setAssignedDept] = useState("Water & Sanitation Services Company Mardan (WSSCM)");
  const [actionLoading, setActionLoading] = useState(false);

  // Fetch initial data
  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };

      const [resApps, resCmps, resLogs, resFB] = await Promise.all([
        fetch("/api/data/applications", { headers }),
        fetch("/api/data/complaints", { headers }),
        fetch("/api/services/activity", { headers }),
        fetch("/api/data/feedback")
      ]);

      const dataApps = await resApps.json();
      const dataCmps = await resCmps.json();
      const dataLogs = await resLogs.json();
      const dataFB = await resFB.json();

      setApplications(Array.isArray(dataApps) ? dataApps : []);
      setComplaints(Array.isArray(dataCmps) ? dataCmps : []);
      setAllActivity(Array.isArray(dataLogs) ? dataLogs : []);
      setFeedbacks(Array.isArray(dataFB) ? dataFB : []);
      setError(null);
    } catch (err: any) {
      setError("Failed to synchronize board telemetry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Handle patch state transitions
  const handleAction = async (action: string) => {
    if (!selectedCase) return;
    if (!remarks.trim()) {
      alert("Remarks and formal explanation are mandatory for every board transition.");
      return;
    }

    setActionLoading(true);
    try {
      const response = await fetch(`/api/data/cases/${selectedCase.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          action,
          remarks: remarks.trim(),
          assignedTo: action === "Assign" ? assignedDept : undefined
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to submit case update.");
      }

      setRemarks("");
      setSelectedCase(null);
      await fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4 text-slate-800">
        <RefreshCw className="h-10 w-10 text-emerald-600 animate-spin" />
        <span className="font-mono text-sm text-slate-400">Loading secure board logs (2027)...</span>
      </div>
    );
  }

  // Stats calculation
  const totalApps = applications.length;
  const totalCmps = complaints.length;
  
  const pendingApps = applications.filter(a => a.status === "Submitted").length;
  const pendingCmps = complaints.filter(c => c.status !== "Resolved" && c.status !== "Rejected").length;
  const totalPending = pendingApps + pendingCmps;

  const approvedApps = applications.filter(a => a.status === "Approved").length;
  const resolvedCmps = complaints.filter(c => c.status === "Resolved").length;
  const totalResolved = approvedApps + resolvedCmps;

  return (
    <div className="space-y-6 text-slate-800 animate-fadeIn">
      
      {/* 1. Overview Dashboard */}
      {activeTab === "dashboard" && (
        <div className="space-y-6">
          
          {/* Welcome Row */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end shrink-0 gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">Assalam-o-Alaikum, Officer</h2>
              <p className="text-slate-500">Manage district administration and track local grievances.</p>
            </div>
            <div className="text-left sm:text-right text-sm">
              <p className="text-slate-400">Current Weather</p>
              <p className="font-bold text-slate-700">28°C • Sunny (Mardan District)</p>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 shrink-0">
            
            {/* Stat Box 1 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-blue-500" /> Total Applications
              </span>
              <div className="flex items-end gap-3 mt-2">
                <h3 className="text-3xl font-bold text-slate-800">
                  <StatNum value={totalApps} />
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">Domiciles, Licenses filed</span>
            </div>

            {/* Stat Box 2 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <ClipboardList className="h-3.5 w-3.5 text-amber-500" /> Total Grievances
              </span>
              <div className="flex items-end gap-3 mt-2">
                <h3 className="text-3xl font-bold text-slate-800">
                  <StatNum value={totalCmps} />
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">Sanitation, electric logs</span>
            </div>

            {/* Stat Box 3 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-emerald-600" /> Total Pending
              </span>
              <div className="flex items-end gap-3 mt-2">
                <h3 className="text-3xl font-bold text-emerald-600">
                  <StatNum value={totalPending} />
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">Awaiting board action</span>
            </div>

            {/* Stat Box 4 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Total Resolved
              </span>
              <div className="flex items-end gap-3 mt-2">
                <h3 className="text-3xl font-bold text-emerald-500">
                  <StatNum value={totalResolved} />
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">Approved & completed</span>
            </div>

          </div>

          {/* District Admin Banner */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 z-10 max-w-xl">
              <h3 className="text-base font-bold font-mono text-emerald-600 flex items-center gap-1.5">
                <ShieldCheck className="h-5 w-5" /> MARDAN GRIEVANCE SUPERVISOR BOARD (2027)
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                As a District Admin Officer, you possess the administrative power to assign grievances, track domicile files, and sign certificate issuances. Every transition enforces **mandatory remarks** for public auditing.
              </p>
            </div>

            <div className="flex shrink-0 gap-3 z-10">
              <button
                onClick={() => setActiveTab("applications")}
                className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs font-mono font-bold py-2.5 px-4 rounded-xl transition-all cursor-pointer"
              >
                Inspect Applications
              </button>
              <button
                onClick={() => setActiveTab("complaints")}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-sans font-black py-2.5 px-4 rounded-xl shadow-md shadow-cyan-500/10 transition-all cursor-pointer animate-pulse"
              >
                Inspect Complaints
              </button>
            </div>
          </div>

          {/* Quick Case Tables Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Urgent Pending Applications */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-emerald-600" /> Pending Applications ({pendingApps})
                </h4>
                <button onClick={() => setActiveTab("applications")} className="text-emerald-600 hover:text-emerald-500 text-xs font-mono flex items-center">
                  Audit Hub <ChevronRight className="h-3 w-3" />
                </button>
              </div>

              {applications.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center font-mono">No application records registered.</p>
              ) : (
                <div className="space-y-2.5">
                  {applications.filter(a => a.status === "Submitted").slice(0, 3).map(app => (
                    <div
                      key={app.id}
                      onClick={() => setSelectedCase(app)}
                      className="p-3 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl cursor-pointer transition-all flex items-center justify-between"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-slate-700">{app.type} File</div>
                        <div className="text-[10px] text-slate-400 font-mono flex gap-2">
                          <span>Applicant: {app.applicantName}</span>
                          <span>•</span>
                          <span>{app.date}</span>
                        </div>
                      </div>
                      <span className="text-[9px] uppercase font-mono px-2 py-0.5 rounded border border-amber-500/20 bg-amber-500/10 text-amber-400">
                        {app.status}
                      </span>
                    </div>
                  ))}
                  {applications.filter(a => a.status === "Submitted").length === 0 && (
                    <p className="text-xs text-slate-400 py-4 text-center font-mono">No pending applications left.</p>
                  )}
                </div>
              )}
            </div>

            {/* Active Complaints */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <ClipboardList className="h-4 w-4 text-emerald-600" /> Pending Complaints ({pendingCmps})
                </h4>
                <button onClick={() => setActiveTab("complaints")} className="text-emerald-600 hover:text-emerald-500 text-xs font-mono flex items-center">
                  Registry Hub <ChevronRight className="h-3 w-3" />
                </button>
              </div>

              {complaints.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center font-mono">No complaints registered.</p>
              ) : (
                <div className="space-y-2.5">
                  {complaints.filter(c => c.status !== "Resolved" && c.status !== "Rejected").slice(0, 3).map(cmp => (
                    <div
                      key={cmp.id}
                      onClick={() => setSelectedCase(cmp)}
                      className="p-3 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl cursor-pointer transition-all flex items-center justify-between"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{cmp.title}</div>
                        <div className="text-[10px] text-slate-400 font-mono flex gap-2">
                          <span>Sector: {cmp.category}</span>
                          <span>•</span>
                          <span>{cmp.date}</span>
                        </div>
                      </div>
                      <span className="text-[9px] uppercase font-mono px-2 py-0.5 rounded border border-amber-500/20 bg-amber-500/10 text-amber-400 animate-pulse">
                        {cmp.status}
                      </span>
                    </div>
                  ))}
                  {complaints.filter(c => c.status !== "Resolved" && c.status !== "Rejected").length === 0 && (
                    <p className="text-xs text-slate-400 py-4 text-center font-mono">All complaints resolved.</p>
                  )}
                </div>
              )}
            </div>

          </div>

          {/* Feedback audit section */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 pb-2 border-b border-slate-200">
              Citizen Feedback & Experience Logs
            </h4>
            
            {feedbacks.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No citizen feedback reviews registered.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {feedbacks.map(fb => (
                  <div key={fb.id} className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="text-xs font-bold text-slate-700">{fb.title}</div>
                        <span className="text-[9px] text-slate-400 font-mono">Case ID: {fb.caseId}</span>
                      </div>
                      <div className="flex gap-0.5 text-amber-400">
                        {Array(fb.rating).fill(null).map((_, i) => (
                          <Star key={i} className="h-3 w-3 text-amber-400" fill="currentColor" />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 italic">"{fb.comment}"</p>
                    <div className="text-[9px] text-slate-400 font-mono text-right">- {fb.user}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* 2. Applications Audit Hub Tab */}
      {activeTab === "applications" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
          <div>
            <h3 className="text-sm font-bold font-mono text-emerald-600 uppercase">Applications Auditing Desk</h3>
            <p className="text-xs text-slate-400">Perform Domicile, Arms or Birth Certificate approvals. Enforces formal audit trail remarks.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {applications.map(app => (
              <div
                key={app.id}
                onClick={() => setSelectedCase(app)}
                className="bg-slate-50 border border-slate-200 hover:border-slate-300 p-4 rounded-xl transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-slate-700">{app.type} File</span>
                    <span className={`text-[9px] uppercase font-mono px-2 py-0.5 rounded border ${
                      app.status === "Approved" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" :
                      app.status === "Rejected" ? "bg-red-500/10 border-red-500/20 text-red-600" :
                      "bg-amber-500/10 border-amber-500/20 text-amber-400"
                    }`}>
                      {app.status}
                    </span>
                  </div>

                  <div className="text-[10px] font-mono text-slate-400">
                    Applicant CNIC: <span className="text-slate-600">{app.cnic}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-900 text-[10px] text-slate-400 font-mono">
                  <span>ID: {app.id}</span>
                  <span>Date: {app.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Complaints Registry Tab */}
      {activeTab === "complaints" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
          <div>
            <h3 className="text-sm font-bold font-mono text-emerald-600 uppercase">Grievances Registry Desk</h3>
            <p className="text-xs text-slate-400">Manage, assign, or resolve sanitation/pothole tickets. Enforces operational remarks.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {complaints.map(cmp => (
              <div
                key={cmp.id}
                onClick={() => setSelectedCase(cmp)}
                className="bg-slate-50 border border-slate-200 hover:border-slate-300 p-4 rounded-xl transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{cmp.title}</span>
                    <span className={`text-[9px] uppercase font-mono px-2 py-0.5 rounded border ${
                      cmp.status === "Resolved" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" :
                      cmp.status === "Rejected" ? "bg-red-500/10 border-red-500/20 text-red-600" :
                      "bg-amber-500/10 border-amber-500/20 text-amber-400 animate-pulse"
                    }`}>
                      {cmp.status}
                    </span>
                  </div>

                  <div className="text-[10px] font-mono text-slate-400">
                    Category: <span className="text-slate-600">{cmp.category}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-900 text-[10px] text-slate-400 font-mono">
                  <span>ID: {cmp.id}</span>
                  <span>Date: {cmp.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Unified Activity Monitor Tab */}
      {activeTab === "activity" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
          <div>
            <h3 className="text-sm font-bold font-mono text-emerald-600 uppercase flex items-center gap-2">
              <Terminal className="h-4 w-4" /> CLUSTER-WIDE ACTIVITY MONITOR
            </h3>
            <p className="text-xs text-slate-400">Simultaneous real-time logging of citizen entries, officer reviews, feedback submissions, and system events.</p>
          </div>

          <ActivityFeed 
            logs={allActivity} 
            showFilters={true} 
            filterType={activityFilter} 
            onFilterChange={(f) => setActivityFilter(f)} 
          />
        </div>
      )}

      {/* 5. Telemetry & Chaos Panel Tab */}
      {activeTab === "telemetry" && (
        <div className="space-y-6">
          
          {/* Static simulated Grafana description */}
          <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between">
            <div className="space-y-1">
              <h4 className="text-xs font-mono font-bold uppercase text-emerald-600 flex items-center gap-1.5">
                <Server className="h-4 w-4" /> Embedded Grafana Telemetry Console (2027)
              </h4>
              <p className="text-xs text-slate-400">
                Visualizing cluster metrics scraped every 1s. Test robustness under active fault-tolerance kill signals below.
              </p>
            </div>
          </div>

          <ChaosDemoPanel />

        </div>
      )}


      {/* --- CASE DETAIL & ACTIONS DIALOG MODAL --- */}
      {selectedCase && (
        <div className="fixed inset-0 bg-slate-50/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 text-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto animate-popIn">
            
            <div className="flex justify-between items-start border-b border-slate-200 pb-3">
              <div>
                <span className="text-[9px] uppercase font-mono bg-slate-50 text-emerald-600 border border-slate-200 px-2 py-0.5 rounded">
                  CASE ID: {selectedCase.id}
                </span>
                <h3 className="text-sm font-bold text-slate-800 font-sans mt-2">
                  {selectedCase.id.startsWith("APP") ? `${selectedCase.type} Application` : selectedCase.title}
                </h3>
              </div>
              <button onClick={() => { setSelectedCase(null); setRemarks(""); }} className="text-slate-400 hover:text-slate-700 font-bold font-mono text-sm">✕</button>
            </div>

            <div className="space-y-4 text-xs font-sans">
              
              {/* Detailed specs */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 font-mono text-[11px] leading-relaxed">
                <div>
                  <span className="text-slate-400">Applicant:</span>{" "}
                  <span className="text-slate-600">{selectedCase.applicantName || selectedCase.complainantName}</span>
                </div>
                <div>
                  <span className="text-slate-400">CNIC:</span>{" "}
                  <span className="text-slate-600">{selectedCase.cnic}</span>
                </div>
                <div>
                  <span className="text-slate-400">Submitted:</span>{" "}
                  <span className="text-slate-600">{selectedCase.date}</span>
                </div>
                <div>
                  <span className="text-slate-400">Current State:</span>{" "}
                  <span className="text-emerald-600 font-bold">{selectedCase.status}</span>
                </div>
              </div>

              {/* Case details */}
              {selectedCase.description && (
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400 font-mono">LODGED DESCRIPTION:</div>
                  <p className="text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    {selectedCase.description}
                  </p>
                </div>
              )}

              {/* Immutable Timeline */}
              <div className="space-y-2 border-t border-slate-200 pt-3">
                <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block">Historic Case Timeline Log</span>
                <div className="relative border-l border-slate-200 pl-4 space-y-3 ml-2">
                  {selectedCase.auditLog.map((log: any, idx: number) => (
                    <div key={idx} className="relative text-[10px] leading-relaxed">
                      <span className="absolute -left-[21px] top-1.5 h-1.5 w-1.5 rounded-full bg-slate-700"></span>
                      <div>
                        <div className="flex justify-between items-center gap-2 text-slate-400 font-mono text-[9px]">
                          <span>Action: {log.action}</span>
                          <span>{log.date}</span>
                        </div>
                        <div className="text-slate-400 font-mono text-[9px]">By: {log.by}</div>
                        <p className="text-slate-600 italic">"{log.remarks}"</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ACTIVE BOARD WORKFLOW OPTIONS (State transitions) */}
              <div className="border-t border-slate-200 pt-4 space-y-3.5">
                <span className="text-[10px] text-emerald-600 font-mono font-bold uppercase tracking-wider block">
                  District Board Action panel
                </span>

                {/* Enforced Audit Remarks Field */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold uppercase text-slate-400">
                    Mandatory Administrative Remarks Explanation <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Provide a formal auditing explanation for this status update. Approvals, rejections, or transitions require legal remarks."
                    className="w-full bg-slate-50 border border-slate-200 focus:border-cyan-500 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-600 focus:outline-none"
                  />
                </div>

                {/* Conditional Actions depending on Case type */}
                {selectedCase.id.startsWith("APP") ? (
                  /* APPLICATIONS FLOW: Approved, Rejected */
                  selectedCase.status === "Submitted" ? (
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => handleAction("Approve")}
                        disabled={remarks.trim() === ""}
                        className={`py-2 px-3 rounded-lg font-mono text-xs font-bold text-white bg-emerald-400 hover:bg-emerald-300 flex items-center justify-center gap-1 cursor-pointer ${
                          remarks.trim() === "" ? "opacity-40 cursor-not-allowed" : ""
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve & Sign File
                      </button>
                      
                      <button
                        onClick={() => handleAction("Reject")}
                        disabled={remarks.trim() === ""}
                        className={`py-2 px-3 rounded-lg font-mono text-xs font-bold text-slate-800 bg-red-600 hover:bg-red-500 flex items-center justify-center gap-1 cursor-pointer ${
                          remarks.trim() === "" ? "opacity-40 cursor-not-allowed" : ""
                        }`}
                      >
                        <XCircle className="h-4 w-4" /> Reject Certificate
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] font-mono text-slate-400 py-1 text-center border border-dashed border-slate-200 rounded">
                      Application file completed. State lock active.
                    </div>
                  )
                ) : (
                  /* COMPLAINTS FLOW: Assign -> In-Progress -> Resolve | Reject */
                  <div className="space-y-3">
                    
                    {/* ASSIGNMENT COMPONENT - only if Submitted */}
                    {selectedCase.status === "Submitted" && (
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                        <label className="text-[10px] font-mono font-bold uppercase text-slate-400">
                          Target Operations Department
                        </label>
                        <select
                          value={assignedDept}
                          onChange={(e) => setAssignedDept(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-none text-slate-600 focus:border-cyan-500"
                        >
                          <option value="Water & Sanitation Services Company Mardan (WSSCM)">WSSCM Sanitation Div</option>
                          <option value="Municipal Committee Electric Division">Municipal Electric Div</option>
                          <option value="Mardan Road & Highway Department">Highway Div</option>
                          <option value="Deputy Commissioner Law & Order Div">Law & Order Division</option>
                        </select>
                        
                        <button
                          onClick={() => handleAction("Assign")}
                          disabled={remarks.trim() === ""}
                          className={`w-full py-2 rounded-lg font-mono text-xs font-bold text-white bg-emerald-500 hover:bg-cyan-300 flex items-center justify-center gap-1 cursor-pointer ${
                            remarks.trim() === "" ? "opacity-40 cursor-not-allowed" : ""
                          }`}
                        >
                          Assign to Department Pool
                        </button>
                      </div>
                    )}

                    {/* ACTIONS ROW FOR COMPLAINTS */}
                    <div className="flex flex-wrap gap-2">
                      {/* Move to In-Progress from Assigned/Submitted */}
                      {(selectedCase.status === "Submitted" || selectedCase.status === "Assigned") && (
                        <button
                          onClick={() => handleAction("In-Progress")}
                          disabled={remarks.trim() === ""}
                          className={`flex-1 py-2 px-3 rounded-lg font-mono text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center justify-center gap-1 cursor-pointer ${
                            remarks.trim() === "" ? "opacity-40 cursor-not-allowed" : ""
                          }`}
                        >
                          <Clock className="h-4 w-4 text-emerald-600" /> Start Field Operations
                        </button>
                      )}

                      {/* Move to Resolved */}
                      {(selectedCase.status === "In-Progress" || selectedCase.status === "Assigned") && (
                        <button
                          onClick={() => handleAction("Resolve")}
                          disabled={remarks.trim() === ""}
                          className={`flex-1 py-2 px-3 rounded-lg font-mono text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-white flex items-center justify-center gap-1 cursor-pointer ${
                            remarks.trim() === "" ? "opacity-40 cursor-not-allowed" : ""
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" /> Resolve Grievance
                        </button>
                      )}

                      {/* Reject complaint (can be done anytime unless finalized) */}
                      {selectedCase.status !== "Resolved" && selectedCase.status !== "Rejected" && (
                        <button
                          onClick={() => handleAction("Reject")}
                          disabled={remarks.trim() === ""}
                          className={`py-2 px-3 rounded-lg font-mono text-xs font-bold bg-red-50 hover:bg-red-600 border border-red-500/20 text-red-600 flex items-center justify-center gap-1 cursor-pointer ${
                            remarks.trim() === "" ? "opacity-40 cursor-not-allowed" : ""
                          }`}
                        >
                          <XCircle className="h-4 w-4" /> Dismiss Complaint
                        </button>
                      )}
                    </div>

                    {/* Final state message */}
                    {(selectedCase.status === "Resolved" || selectedCase.status === "Rejected") && (
                      <div className="text-[11px] font-mono text-slate-400 py-1 text-center border border-dashed border-slate-200 rounded">
                        Grievance ticket closed. Logged as final.
                      </div>
                    )}

                  </div>
                )}

              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
