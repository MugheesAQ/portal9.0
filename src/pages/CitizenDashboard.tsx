import React, { useState, useEffect, useRef } from "react";
import { Application, Complaint, ActivityLog, Feedback } from "../types";
import StatNum from "../components/StatNum";
import ActivityFeed from "../components/ActivityFeed";
import { 
  FileText, ClipboardList, PlusCircle, CheckCircle, Clock, AlertCircle, 
  HelpCircle, ChevronRight, CornerDownRight, Star, Send, Bot, AlertTriangle, Sparkles, Building, RefreshCw 
} from "lucide-react";

interface CitizenDashboardProps {
  token: string;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function CitizenDashboard({ token, activeTab, setActiveTab }: CitizenDashboardProps) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [myActivity, setMyActivity] = useState<ActivityLog[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Forms State
  const [showNewAppModal, setShowNewAppModal] = useState(false);
  const [appType, setAppType] = useState("Domicile");
  const [appDept, setAppDept] = useState("Mardan Revenue Department");
  const [appRemarks, setAppRemarks] = useState("");

  const [showNewCmpModal, setShowNewCmpModal] = useState(false);
  const [cmpCategory, setCmpCategory] = useState("Water & Sanitation");
  const [cmpTitle, setCmpTitle] = useState("");
  const [cmpLocation, setCmpLocation] = useState("");
  const [cmpDescription, setCmpDescription] = useState("");
  const [cmpRemarks, setCmpRemarks] = useState("");

  // Detail & Feedback State
  const [selectedCase, setSelectedCase] = useState<any | null>(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");

  // Gemini AI Chat State
  const [aiInput, setAiInput] = useState("");
  const [aiHistory, setAiHistory] = useState<{ role: "user" | "model"; text: string }[]>([
    { role: "model", text: "Assalam-o-Alaikum! I am your Official Mardan Citizen Assistance AI. How can I help you draft a grievance letter, check Domicile application files, or find WSSCM complaint sectors today?" }
  ]);
  const [aiLoading, setAiLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Fetch initial data
  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };

      const [resApps, resCmps, resLogs, resFB] = await Promise.all([
        fetch("/api/data/applications", { headers }),
        fetch("/api/data/complaints", { headers }),
        fetch("/api/services/activity/mine", { headers }),
        fetch("/api/data/feedback")
      ]);

      const dataApps = await resApps.json();
      const dataCmps = await resCmps.json();
      const dataLogs = await resLogs.json();
      const dataFB = await resFB.json();

      setApplications(Array.isArray(dataApps) ? dataApps : []);
      setComplaints(Array.isArray(dataCmps) ? dataCmps : []);
      setMyActivity(Array.isArray(dataLogs) ? dataLogs : []);
      setFeedbacks(Array.isArray(dataFB) ? dataFB : []);
      setError(null);
    } catch (err: any) {
      setError("Failed to synchronize citizen records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [aiHistory]);

  // App submission
  const handleAppSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appRemarks.trim()) return;

    try {
      const response = await fetch("/api/data/applications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          type: appType,
          department: appDept,
          remarks: appRemarks
        })
      });

      if (!response.ok) throw new Error("Could not register application files.");
      
      setShowNewAppModal(false);
      setAppRemarks("");
      await fetchData();
      setActiveTab("applications");
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Complaint submission
  const handleCmpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmpTitle.trim() || !cmpLocation.trim() || !cmpDescription.trim() || !cmpRemarks.trim()) return;

    try {
      const response = await fetch("/api/data/complaints", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          category: cmpCategory,
          title: cmpTitle,
          description: cmpDescription,
          location: cmpLocation,
          remarks: cmpRemarks
        })
      });

      if (!response.ok) throw new Error("Could not submit complaint.");

      setShowNewCmpModal(false);
      setCmpTitle("");
      setCmpLocation("");
      setCmpDescription("");
      setCmpRemarks("");
      await fetchData();
      setActiveTab("complaints");
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Submit Feedback
  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;

    try {
      const isApp = selectedCase.id.startsWith("APP");
      const response = await fetch("/api/data/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          caseId: selectedCase.id,
          caseType: isApp ? "application" : "complaint",
          title: isApp ? selectedCase.type : selectedCase.title,
          rating: feedbackRating,
          comment: feedbackComment
        })
      });

      if (!response.ok) throw new Error("Could not log feedback.");

      setShowFeedbackModal(false);
      setFeedbackComment("");
      setFeedbackRating(5);
      setSelectedCase(null);
      await fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Gemini AI send message
  const handleAiSend = async (messageText: string) => {
    const text = messageText || aiInput;
    if (!text.trim() || aiLoading) return;

    setAiInput("");
    setAiHistory(prev => [...prev, { role: "user", text }]);
    setAiLoading(true);

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: aiHistory
        })
      });

      const data = await response.json();
      setAiHistory(prev => [...prev, { role: "model", text: data.text || "I was unable to retrieve a response from Mardan AI at this time." }]);
    } catch (e: any) {
      setAiHistory(prev => [...prev, { role: "model", text: "Offline Alert: Network connection issue or API rate limit reached." }]);
    } finally {
      setAiLoading(false);
    }
  };

  // Quick prompt triggers
  const promptChips = [
    { label: "Domicile requirements?", text: "What are the exact paperwork requirements for a Mardan Domicile Certificate?" },
    { label: "Draft Road Repair letter", text: "Can you draft a professional grievance letter regarding deep potholes on Shamsi Road to the Deputy Commissioner Mardan?" },
    { label: "Sewerage (WSSCM) help", text: "Explain how sewage drainage works under the WSSCM Mardan administration and how to lodge complaints." }
  ];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <RefreshCw className="h-10 w-10 text-emerald-500 animate-spin" />
        <span className="font-mono text-sm text-slate-500">Synchronizing secure citizen state (2027)...</span>
      </div>
    );
  }

  // Derived stats
  const totalApps = applications.length;
  const totalCmps = complaints.length;
  const activeCases = 
    applications.filter(a => a.status === "Submitted").length + 
    complaints.filter(c => c.status !== "Resolved" && c.status !== "Rejected").length;
  const resolvedCases = 
    applications.filter(a => a.status === "Approved").length + 
    complaints.filter(c => c.status === "Resolved").length;

  return (
    <div className="space-y-6">
      
      {/* 1. Overview Tab content */}
      {activeTab === "dashboard" && (
        <div className="space-y-6 animate-fadeIn">
          
          {/* Welcome Row */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end shrink-0 gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">Assalam-o-Alaikum</h2>
              <p className="text-slate-500">Manage your civic services and track your applications in Mardan.</p>
            </div>
            <div className="text-left sm:text-right text-sm">
              <p className="text-slate-400">Current Weather</p>
              <p className="font-bold text-slate-700">28°C • Sunny (Mardan District)</p>
            </div>
          </div>

          {/* Bento grid stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 shrink-0">
            
            {/* Stat Item 1 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-blue-500" /> Applications
              </span>
              <div className="flex items-end gap-3 mt-2">
                <h3 className="text-3xl font-bold text-slate-800">
                  <StatNum value={totalApps} />
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">Active files logged</span>
            </div>

            {/* Stat Item 2 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <ClipboardList className="h-3.5 w-3.5 text-amber-500" /> Grievances
              </span>
              <div className="flex items-end gap-3 mt-2">
                <h3 className="text-3xl font-bold text-slate-800">
                  <StatNum value={totalCmps} />
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">Registered complaints</span>
            </div>

            {/* Stat Item 3 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-emerald-500" /> Active Cases
              </span>
              <div className="flex items-end gap-3 mt-2">
                <h3 className="text-3xl font-bold text-slate-800">
                  <StatNum value={activeCases} />
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">Awaiting board action</span>
            </div>

            {/* Stat Item 4 */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <CheckCircle className="h-3.5 w-3.5 text-purple-500" /> Resolved Cases
              </span>
              <div className="flex items-end gap-3 mt-2">
                <h3 className="text-3xl font-bold text-slate-800">
                  <StatNum value={resolvedCases} />
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">Resolved & approved</span>
            </div>

          </div>

          {/* Services & Activity Split styled Quick Actions */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-widest">Quick E-Services</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => setShowNewAppModal(true)}
                className="bg-white border border-slate-200 p-4 rounded-xl hover:border-emerald-300 transition-all flex gap-4 text-left cursor-pointer shadow-sm group"
              >
                <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-600 shrink-0 group-hover:bg-emerald-200 transition-colors">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-bold text-slate-800">Certificate Request</p>
                  <p className="text-xs text-slate-500 mt-1">Apply for Domicile, Arms, or Birth certificates instantly.</p>
                </div>
              </button>

              <button
                onClick={() => setShowNewCmpModal(true)}
                className="bg-white border border-slate-200 p-4 rounded-xl hover:border-emerald-300 transition-all flex gap-4 text-left cursor-pointer shadow-sm group"
              >
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 shrink-0 group-hover:bg-blue-200 transition-colors">
                  <ClipboardList className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-bold text-slate-800">Lodge Grievance</p>
                  <p className="text-xs text-slate-500 mt-1">Report sanitation, street lights, or encroachment issues.</p>
                </div>
              </button>
            </div>
          </div>

          {/* Recent Auditable Cases List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Recent Applications card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
              <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-emerald-500" /> Recent Applications ({applications.length})
                </h4>
                <button onClick={() => setActiveTab("applications")} className="text-emerald-600 hover:text-emerald-700 text-xs font-mono flex items-center">
                  View All <ChevronRight className="h-3 w-3" />
                </button>
              </div>

              {applications.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No applications filed yet.</p>
              ) : (
                <div className="space-y-3">
                  {applications.slice(0, 3).map(app => (
                    <div 
                      key={app.id}
                      onClick={() => setSelectedCase(app)}
                      className="p-3 bg-white hover:border-emerald-300 hover:bg-slate-50 rounded-xl border border-slate-200 hover:border-slate-200 transition-all cursor-pointer flex justify-between items-center gap-3"
                    >
                      <div className="space-y-1">
                        <div className="font-sans text-xs font-bold text-slate-800">{app.type} Application</div>
                        <div className="text-[10px] text-slate-400 font-mono flex gap-2">
                          <span>ID: {app.id}</span>
                          <span>•</span>
                          <span>{app.date}</span>
                        </div>
                      </div>

                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                        app.status === "Approved" ? "bg-emerald-50 border-emerald-100 text-emerald-700" :
                        app.status === "Rejected" ? "bg-red-50 border-red-100 text-red-700" :
                        "bg-amber-50 border-amber-100 text-amber-700"
                      }`}>
                        {app.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Complaints Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
              <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <ClipboardList className="h-4 w-4 text-emerald-500" /> Recent Complaints ({complaints.length})
                </h4>
                <button onClick={() => setActiveTab("complaints")} className="text-emerald-600 hover:text-emerald-700 text-xs font-mono flex items-center">
                  View All <ChevronRight className="h-3 w-3" />
                </button>
              </div>

              {complaints.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No complaints filed yet.</p>
              ) : (
                <div className="space-y-3">
                  {complaints.slice(0, 3).map(cmp => (
                    <div 
                      key={cmp.id}
                      onClick={() => setSelectedCase(cmp)}
                      className="p-3 bg-white hover:border-emerald-300 hover:bg-slate-50 rounded-xl border border-slate-200 hover:border-slate-200 transition-all cursor-pointer flex justify-between items-center gap-3"
                    >
                      <div className="space-y-1">
                        <div className="font-sans text-xs font-bold text-slate-800 truncate max-w-[180px]">{cmp.title}</div>
                        <div className="text-[10px] text-slate-400 font-mono flex gap-2">
                          <span>ID: {cmp.id}</span>
                          <span>•</span>
                          <span>{cmp.date}</span>
                        </div>
                      </div>

                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                        cmp.status === "Resolved" ? "bg-emerald-50 border-emerald-100 text-emerald-700" :
                        cmp.status === "Rejected" ? "bg-red-50 border-red-100 text-red-700" :
                        "bg-amber-50 border-amber-100 text-amber-700 animate-pulse"
                      }`}>
                        {cmp.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Activity Timeline Segment */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 pb-2 border-b border-slate-50">
              My Activity Log stream (Secured 2027)
            </h4>
            <ActivityFeed logs={myActivity} />
          </div>

        </div>
      )}

      {/* 2. My Applications Tab */}
      {activeTab === "applications" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm animate-fadeIn">
          <div className="flex justify-between items-center pb-3 border-b border-slate-50">
            <div>
              <h3 className="text-sm font-bold font-mono text-slate-800">My Applications Registry</h3>
              <p className="text-xs text-slate-400">File domicile, marriage, birth or arms documents and inspect timeline trails.</p>
            </div>
            <button
              onClick={() => setShowNewAppModal(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs font-mono py-2 px-3 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" /> New File
            </button>
          </div>

          {applications.length === 0 ? (
            <p className="text-center py-10 text-slate-400 text-sm font-mono">No certificate requests filed yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {applications.map(app => (
                <div 
                  key={app.id}
                  onClick={() => setSelectedCase(app)}
                  className="bg-white hover:border-emerald-300 hover:bg-slate-50 border border-slate-200 hover:border-slate-200 transition-all p-4 rounded-xl cursor-pointer flex flex-col justify-between gap-3 relative overflow-hidden"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <span className="font-sans text-xs font-bold text-slate-800">{app.type} Certificate</span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                        app.status === "Approved" ? "bg-emerald-50 border-emerald-100 text-emerald-700" :
                        app.status === "Rejected" ? "bg-red-50 border-red-100 text-red-700" :
                        "bg-amber-50 border-amber-100 text-amber-700"
                      }`}>
                        {app.status}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-mono text-slate-400">Department Pool:</div>
                      <div className="text-xs text-slate-700 truncate">{app.department}</div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-200/60 text-[10px] text-slate-400 font-mono">
                    <span>ID: {app.id}</span>
                    <span>Filed: {app.date}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. My Complaints Tab */}
      {activeTab === "complaints" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm animate-fadeIn">
          <div className="flex justify-between items-center pb-3 border-b border-slate-50">
            <div>
              <h3 className="text-sm font-bold font-mono text-slate-800">My Grievances Register</h3>
              <p className="text-xs text-slate-400">Report sewage burst, street outages, or potholes. Inspected by board officers.</p>
            </div>
            <button
              onClick={() => setShowNewCmpModal(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs font-mono py-2 px-3 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" /> Lodge Grievance
            </button>
          </div>

          {complaints.length === 0 ? (
            <p className="text-center py-10 text-slate-400 text-sm font-mono">No grievance tickets lodged yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {complaints.map(cmp => (
                <div 
                  key={cmp.id}
                  onClick={() => setSelectedCase(cmp)}
                  className="bg-white hover:border-emerald-300 hover:bg-slate-50 border border-slate-200 hover:border-slate-200 transition-all p-4 rounded-xl cursor-pointer flex flex-col justify-between gap-3 relative overflow-hidden"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <span className="font-sans text-xs font-bold text-slate-800 truncate max-w-[180px]">{cmp.title}</span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                        cmp.status === "Resolved" ? "bg-emerald-50 border-emerald-100 text-emerald-700" :
                        cmp.status === "Rejected" ? "bg-red-50 border-red-100 text-red-700" :
                        "bg-amber-50 border-amber-100 text-amber-700"
                      }`}>
                        {cmp.status}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-mono text-slate-400">Location:</div>
                      <div className="text-xs text-slate-700 truncate">{cmp.location}</div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-200/60 text-[10px] text-slate-400 font-mono">
                    <span>ID: {cmp.id}</span>
                    <span>Lodged: {cmp.date}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Mardan AI Assistant Tab */}
      {activeTab === "assistant" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[520px] overflow-hidden animate-fadeIn">
          
          {/* AI Banner */}
          <div className="bg-slate-900 text-slate-100 p-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold font-mono text-emerald-400 tracking-wide">MARDAN OFFICIAL E-GOV AI</h3>
                <p className="text-[9px] text-slate-400">Powered by Gemini 3.5 Flash • English, Pashto, Urdu</p>
              </div>
            </div>
            
            <div className="text-[9px] font-mono bg-slate-950 text-amber-500 px-2 py-0.5 rounded border border-slate-800">
              Demo Mode Active
            </div>
          </div>

          {/* Quick suggestions area */}
          <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex flex-wrap gap-2">
            {promptChips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleAiSend(chip.text)}
                className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 hover:border-slate-300 rounded-md py-1 px-2 text-[10px] font-sans transition-all flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="h-3 w-3 text-emerald-500" />
                {chip.label}
              </button>
            ))}
          </div>

          {/* Chat Bubble Thread */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {aiHistory.map((item, index) => {
              const isUser = item.role === "user";
              return (
                <div key={index} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                  <div className={`p-3 rounded-2xl text-xs max-w-xl shadow-sm leading-relaxed ${
                    isUser
                      ? "bg-emerald-600 text-white rounded-tr-none"
                      : "bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200/50"
                  }`}>
                    {!isUser && (
                      <div className="text-[9px] font-mono text-emerald-600 font-bold tracking-wider uppercase mb-1 flex items-center gap-1">
                        <Bot className="h-3 w-3" /> Mardan AI
                      </div>
                    )}
                    <p className="whitespace-pre-line">{item.text}</p>
                  </div>
                </div>
              );
            })}
            
            {aiLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 border border-slate-200 p-3 rounded-2xl text-xs max-w-sm rounded-tl-none flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 text-emerald-500 animate-spin" />
                  <span className="font-mono text-slate-500">Mardan AI is drafting procedural guide...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Box */}
          <div className="p-3 border-t border-slate-200 bg-white hover:border-emerald-300">
            <div className="flex gap-2">
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAiSend("")}
                placeholder="Ask about Mardan certificates, DC grievance templates..."
                className="flex-1 bg-white border border-slate-200 focus:border-emerald-500/50 rounded-xl px-4 text-xs focus:outline-none transition-all py-2.5"
              />
              <button
                onClick={() => handleAiSend("")}
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl py-2 px-4 transition-all flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>

        </div>
      )}


      {/* --- MODALS SECTION --- */}

      {/* 1. NEW APPLICATION MODAL */}
      {showNewAppModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-2xl animate-popIn">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold font-mono text-slate-800 uppercase flex items-center gap-1.5">
                <FileText className="h-5 w-5 text-emerald-600" /> Start Certificate Registry (2027)
              </h3>
              <button onClick={() => setShowNewAppModal(false)} className="text-slate-400 hover:text-slate-600 font-bold font-mono text-xs">✕</button>
            </div>

            <form onSubmit={handleAppSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">Applicant Name</label>
                <input type="text" disabled value="Muhammad Ali (CNIC: 11111-2222222-3)" className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs font-mono text-slate-500" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">Certificate Type</label>
                <select
                  value={appType}
                  onChange={(e) => {
                    setAppType(e.target.value);
                    const depts: Record<string, string> = {
                      Domicile: "Mardan Revenue Department",
                      "Birth Certificate": "Union Council Ward 4, Mardan",
                      "Marriage Certificate": "Union Council Office Register, Mardan",
                      "Arms License": "Deputy Commissioner Office, Mardan"
                    };
                    setAppDept(depts[e.target.value] || "District Administration Board");
                  }}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs focus:outline-none focus:border-emerald-500"
                >
                  <option value="Domicile">District Domicile Certificate</option>
                  <option value="Birth Certificate">Birth Certificate Registry</option>
                  <option value="Marriage Certificate">Official NADRA Marriage Certificate</option>
                  <option value="Arms License">Non-Prohibited Arms Permit</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">Target Department</label>
                <input type="text" disabled value={appDept} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs font-mono text-slate-600" />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">Filing Remarks & Purpose</label>
                <textarea
                  required
                  rows={3}
                  value={appRemarks}
                  onChange={(e) => setAppRemarks(e.target.value)}
                  placeholder="State the purpose of certificate issuance and list the files being submitted (e.g., CNIC copies, Matric certificates, Form B)..."
                  className="w-full bg-white border border-slate-200 focus:border-emerald-500 rounded-lg p-2.5 text-xs focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-mono text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <FileText className="h-4 w-4" /> Submit Application
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. LODGE GRIEVANCE MODAL */}
      {showNewCmpModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-2xl animate-popIn">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold font-mono text-slate-800 uppercase flex items-center gap-1.5">
                <ClipboardList className="h-5 w-5 text-emerald-600" /> Lodge Grievance Ticket (2027)
              </h3>
              <button onClick={() => setShowNewCmpModal(false)} className="text-slate-400 hover:text-slate-600 font-bold font-mono text-xs">✕</button>
            </div>

            <form onSubmit={handleCmpSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">Complaint Category</label>
                <select
                  value={cmpCategory}
                  onChange={(e) => setCmpCategory(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs focus:outline-none focus:border-emerald-500"
                >
                  <option value="Water & Sanitation">Water & Sanitation (WSSCM)</option>
                  <option value="Waste Management">Waste Management Overflow</option>
                  <option value="Street Lights">Street Lights Outage</option>
                  <option value="Road Repair">Potholes & Road Repair</option>
                  <option value="Encroachment">Encroachment & Traffic Blocs</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">Complaint Title</label>
                <input
                  type="text"
                  required
                  value={cmpTitle}
                  onChange={(e) => setCmpTitle(e.target.value)}
                  placeholder="Short summary (e.g., Sewage pipe burst at Sector B)"
                  className="w-full bg-white border border-slate-200 focus:border-emerald-500 rounded-lg p-2.5 text-xs focus:outline-none font-sans font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">Exact Location in Mardan</label>
                <input
                  type="text"
                  required
                  value={cmpLocation}
                  onChange={(e) => setCmpLocation(e.target.value)}
                  placeholder="Street, sector, or landmark (e.g., Shamsi Road, near school)"
                  className="w-full bg-white border border-slate-200 focus:border-emerald-500 rounded-lg p-2.5 text-xs focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">Detailed Description</label>
                <textarea
                  required
                  rows={2}
                  value={cmpDescription}
                  onChange={(e) => setCmpDescription(e.target.value)}
                  placeholder="Explain the issues, damage, or danger to the public..."
                  className="w-full bg-white border border-slate-200 focus:border-emerald-500 rounded-lg p-2.5 text-xs focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">Filing Remarks</label>
                <textarea
                  required
                  rows={2}
                  value={cmpRemarks}
                  onChange={(e) => setCmpRemarks(e.target.value)}
                  placeholder="Initial remarks for the assigned board operator..."
                  className="w-full bg-white border border-slate-200 focus:border-emerald-500 rounded-lg p-2.5 text-xs focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-mono text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <ClipboardList className="h-4 w-4" /> Submit Grievance
              </button>
            </form>
          </div>
        </div>
      )}


      {/* 3. CASE DETAIL & IMMUTABLE TIMELINE MODAL */}
      {selectedCase && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-2xl animate-popIn max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-start border-b border-slate-200 pb-3">
              <div>
                <span className="text-[9px] uppercase font-mono bg-slate-100 text-slate-600 border border-slate-200/80 px-2 py-0.5 rounded">
                  CASE ID: {selectedCase.id}
                </span>
                <h3 className="text-sm font-bold text-slate-900 font-sans mt-2">
                  {selectedCase.id.startsWith("APP") ? `${selectedCase.type} Application` : selectedCase.title}
                </h3>
              </div>
              <button onClick={() => setSelectedCase(null)} className="text-slate-400 hover:text-slate-600 font-bold font-mono text-sm">✕</button>
            </div>

            <div className="space-y-3.5 text-xs">
              
              {/* Type, Location or Details */}
              {selectedCase.id.startsWith("CMP") && (
                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 font-sans">
                  <div>
                    <div className="text-[10px] text-slate-400 font-mono">Category</div>
                    <div className="font-semibold text-slate-800">{selectedCase.category}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 font-mono">Location</div>
                    <div className="font-semibold text-slate-800 truncate" title={selectedCase.location}>
                      {selectedCase.location}
                    </div>
                  </div>
                </div>
              )}

              {/* Description */}
              {selectedCase.description && (
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400 font-mono">Grievance Description:</div>
                  <p className="text-slate-700 bg-white hover:border-emerald-300 p-3 rounded-lg border border-slate-200 font-sans leading-relaxed">
                    {selectedCase.description}
                  </p>
                </div>
              )}

              <div className="space-y-1">
                <div className="text-[10px] text-slate-400 font-mono">Current Status:</div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                    selectedCase.status === "Approved" || selectedCase.status === "Resolved" ? "bg-emerald-50 border-emerald-100 text-emerald-700" :
                    selectedCase.status === "Rejected" ? "bg-red-50 border-red-100 text-red-700" :
                    "bg-amber-50 border-amber-100 text-amber-700 animate-pulse"
                  }`}>
                    {selectedCase.status}
                  </span>
                  
                  {selectedCase.assignedTo && (
                    <span className="text-[10px] text-slate-500 font-mono">
                      (Assigned to: {selectedCase.assignedTo})
                    </span>
                  )}
                </div>
              </div>

              {/* IMMUTABLE AUDIT TIMELINE */}
              <div className="space-y-3 pt-3 border-t border-slate-200">
                <div className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider">
                  Audit Path & Mandatory Remarks Timeline
                </div>

                <div className="relative border-l-2 border-slate-200 pl-4 space-y-4 ml-2">
                  {selectedCase.auditLog.map((log: any, idx: number) => (
                    <div key={idx} className="relative">
                      {/* Timeline dot */}
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-slate-300 border border-white shadow-sm"></span>
                      
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                          <span className="font-bold text-slate-700">Action: {log.action}</span>
                          <span className="text-slate-400">{log.date}</span>
                        </div>
                        <div className="text-slate-500 font-mono text-[10px]">By: {log.by}</div>
                        <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 font-sans text-slate-600 text-xs italic">
                          "{log.remarks}"
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Provide Feedback Button for resolved/approved states */}
              {(selectedCase.status === "Approved" || selectedCase.status === "Resolved") && (
                <div className="pt-4 border-t border-slate-200">
                  <button
                    onClick={() => {
                      setShowFeedbackModal(true);
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-mono text-xs py-2 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Star className="h-4 w-4 text-amber-300" fill="currentColor" /> Submit Experience Feedback
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* 4. FEEDBACK FORM OVERLAY */}
      {showFeedbackModal && selectedCase && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4 shadow-2xl animate-popIn">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold font-mono text-slate-800 uppercase flex items-center gap-1.5">
                <Star className="h-5 w-5 text-amber-500" fill="currentColor" /> Experience Feedback
              </h3>
              <button onClick={() => setShowFeedbackModal(false)} className="text-slate-400 hover:text-slate-600 font-bold font-mono text-xs">✕</button>
            </div>

            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">Case Reference</label>
                <div className="text-xs font-mono font-semibold text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-200">
                  {selectedCase.id} - {selectedCase.id.startsWith("APP") ? selectedCase.type : selectedCase.title}
                </div>
              </div>

              {/* Star selection */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider block">Star Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFeedbackRating(star)}
                      className="p-1 transition-transform hover:scale-110 cursor-pointer"
                    >
                      <Star 
                        className={`h-7 w-7 ${feedbackRating >= star ? "text-amber-400" : "text-slate-200"}`} 
                        fill={feedbackRating >= star ? "currentColor" : "none"} 
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">Comments & Experience Explanation</label>
                <textarea
                  required
                  rows={3}
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder="Detail your experience with the administrative time or electric crew..."
                  className="w-full bg-white border border-slate-200 focus:border-emerald-500 rounded-lg p-2.5 text-xs focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-mono text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                Submit Feedback Review
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
