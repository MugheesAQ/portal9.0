import express, { Request, Response, NextFunction } from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK safely
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// Interfaces & Types
interface AuditLogEntry {
  by: string;
  action: string;
  remarks: string;
  date: string;
}

interface Application {
  id: string;
  cnic: string;
  applicantName: string;
  type: string; // "Domicile", "Birth Certificate", "Marriage Certificate", "Arms License"
  status: "Submitted" | "Approved" | "Rejected";
  date: string;
  department: string;
  auditLog: AuditLogEntry[];
}

interface Complaint {
  id: string;
  cnic: string;
  complainantName: string;
  category: string; // "Water & Sanitation", "Waste Management", "Street Lights", "Road Repair", "Encroachment"
  title: string;
  description: string;
  location: string;
  status: "Submitted" | "Assigned" | "In-Progress" | "Resolved" | "Rejected";
  assignedTo?: string;
  date: string;
  auditLog: AuditLogEntry[];
}

interface ActivityLog {
  id: string;
  actor: string;
  role: "citizen" | "officer" | "system";
  action: string;
  detail: string;
  timestamp: string;
  type: "applications" | "complaints" | "logins" | "feedback" | "system";
}

interface Feedback {
  id: string;
  caseId: string;
  caseType: "application" | "complaint";
  title: string;
  rating: number;
  comment: string;
  user: string;
  timestamp: string;
}

// 2027 Mock Database State (in-memory)
let applications: Application[] = [
  {
    id: "APP-2027-001",
    cnic: "11111-2222222-3",
    applicantName: "Muhammad Ali",
    type: "Domicile",
    status: "Submitted",
    date: "2027-07-02",
    department: "Mardan Revenue Department",
    auditLog: [
      {
        by: "Muhammad Ali",
        action: "Submitted",
        remarks: "Domicile request filed for Mardan District domicile certificate.",
        date: "2027-07-02"
      }
    ]
  },
  {
    id: "APP-2027-002",
    cnic: "11111-2222222-3",
    applicantName: "Muhammad Ali",
    type: "Birth Certificate",
    status: "Approved",
    date: "2027-05-14",
    department: "Union Council Ward 4, Mardan",
    auditLog: [
      {
        by: "Muhammad Ali",
        action: "Submitted",
        remarks: "Newborn registration request with certified hospital slip.",
        date: "2027-05-12"
      },
      {
        by: "DESC-MARDAN-001",
        action: "Approved",
        remarks: "Verified medical records and hospital certificate. Certificate issued.",
        date: "2027-05-14"
      }
    ]
  },
  {
    id: "APP-2027-003",
    cnic: "11111-2222222-3",
    applicantName: "Muhammad Ali",
    type: "Arms License",
    status: "Rejected",
    date: "2027-04-10",
    department: "Deputy Commissioner Office, Mardan",
    auditLog: [
      {
        by: "Muhammad Ali",
        action: "Submitted",
        remarks: "Personal protection license application with security clearance report.",
        date: "2027-04-05"
      },
      {
        by: "DESC-MARDAN-001",
        action: "Rejected",
        remarks: "Security clearance report is incomplete. Applicant requested to submit updated police vetting report.",
        date: "2027-04-10"
      }
    ]
  }
];

let complaints: Complaint[] = [
  {
    id: "CMP-2027-101",
    cnic: "11111-2222222-3",
    complainantName: "Muhammad Ali",
    category: "Water & Sanitation",
    title: "Sewerage Pipe Burst on Shamsi Road",
    description: "The main sewerage pipeline on Shamsi Road near Government High School Mardan has burst, flooding the street and creating massive sanitation issues.",
    location: "Shamsi Road, Near Govt High School, Mardan",
    status: "In-Progress",
    assignedTo: "Water & Sanitation Services Company Mardan (WSSCM)",
    date: "2027-07-01",
    auditLog: [
      {
        by: "Muhammad Ali",
        action: "Submitted",
        remarks: "Water overflow and dirty smell in the area. School children are affected.",
        date: "2027-07-01"
      },
      {
        by: "DESC-MARDAN-001",
        action: "Assigned",
        remarks: "Forwarded to WSSCM field supervisor for immediate cleanup.",
        date: "2027-07-02"
      },
      {
        by: "DESC-MARDAN-001",
        action: "In-Progress",
        remarks: "Excavators deployed at the site, pipeline replacement has started.",
        date: "2027-07-05"
      }
    ]
  },
  {
    id: "CMP-2027-102",
    cnic: "22222-3333333-4",
    complainantName: "Aisha Khan",
    category: "Street Lights",
    title: "Street Lights Outage in Baghdada Sector B",
    description: "All street lights on Lane 4, Baghdada, have been completely out for the last 5 days. It is dark and extremely unsafe at night.",
    location: "Baghdada Sector B, Lane 4, Mardan",
    status: "Resolved",
    assignedTo: "Municipal Committee Electric Division",
    date: "2027-06-18",
    auditLog: [
      {
        by: "Aisha Khan",
        action: "Submitted",
        remarks: "Dangerous dark alleyways at night, high risk of petty crimes.",
        date: "2027-06-18"
      },
      {
        by: "DESC-MARDAN-001",
        action: "Assigned",
        remarks: "Assigned to electric maintenance team.",
        date: "2027-06-19"
      },
      {
        by: "DESC-MARDAN-001",
        action: "In-Progress",
        remarks: "Replacement of fuses and bulbs in progress.",
        date: "2027-06-20"
      },
      {
        by: "DESC-MARDAN-001",
        action: "Resolved",
        remarks: "Electric crew replaced 5 LED bulbs and repaired damaged wiring harness.",
        date: "2027-06-21"
      }
    ]
  },
  {
    id: "CMP-2027-103",
    cnic: "11111-2222222-3",
    complainantName: "Muhammad Ali",
    category: "Road Repair",
    title: "Major Potholes near Sheikh Maltoon Sector C",
    description: "Deep potholes have formed near the main junction of Sheikh Maltoon Sector C, causing vehicle damage and safety hazards for motorcyclists.",
    location: "Sheikh Maltoon Town, Main Sector C Roundabout, Mardan",
    status: "Submitted",
    date: "2027-07-10",
    auditLog: [
      {
        by: "Muhammad Ali",
        action: "Submitted",
        remarks: "Potholes are growing and vehicles are braking abruptly, causing minor collisions.",
        date: "2027-07-10"
      }
    ]
  }
];

let activityLogs: ActivityLog[] = [
  {
    id: "ACT-001",
    actor: "Muhammad Ali",
    role: "citizen",
    action: "Login",
    detail: "Citizen signed in using CNIC 11111-2222222-3",
    timestamp: "2027-07-11T10:00:00Z",
    type: "logins"
  },
  {
    id: "ACT-002",
    actor: "Muhammad Ali",
    role: "citizen",
    action: "Application Submitted",
    detail: "Submitted new application for Domicile (APP-2027-001)",
    timestamp: "2027-07-02T11:15:00Z",
    type: "applications"
  },
  {
    id: "ACT-003",
    actor: "Muhammad Ali",
    role: "citizen",
    action: "Grievance Lodged",
    detail: "Lodged complaint: Sewerage Pipe Burst on Shamsi Road (CMP-2027-101)",
    timestamp: "2027-07-01T09:30:00Z",
    type: "complaints"
  },
  {
    id: "ACT-004",
    actor: "DESC-MARDAN-001",
    role: "officer",
    action: "Case Assigned",
    detail: "Assigned complaint CMP-2027-101 to Water & Sanitation Services Company Mardan",
    timestamp: "2027-07-02T15:45:00Z",
    type: "complaints"
  },
  {
    id: "ACT-005",
    actor: "Aisha Khan",
    role: "citizen",
    action: "Feedback Submitted",
    detail: "Rated resolved complaint CMP-2027-102 with 5 stars: 'Great fast response, lights repaired!'",
    timestamp: "2027-06-21T18:22:00Z",
    type: "feedback"
  }
];

let feedbacks: Feedback[] = [
  {
    id: "FB-001",
    caseId: "CMP-2027-102",
    caseType: "complaint",
    title: "Street Lights Outage in Baghdada Sector B",
    rating: 5,
    comment: "Great response! The municipal electric team fixed the lights in 3 days. Extremely helpful.",
    user: "Aisha Khan",
    timestamp: "2027-06-21T18:22:00Z"
  }
];

// Helper to log system activity
function logSystemActivity(actor: string, role: "citizen" | "officer" | "system", action: string, detail: string, type: "applications" | "complaints" | "logins" | "feedback" | "system") {
  const newLog: ActivityLog = {
    id: `ACT-${Math.floor(100000 + Math.random() * 90000).toString()}`,
    actor,
    role,
    action,
    detail,
    timestamp: new Date().toISOString().replace("2026", "2027"), // Pin to 2027 for presentation
    type
  };
  activityLogs.unshift(newLog);
  if (activityLogs.length > 200) {
    activityLogs.pop();
  }
}

// Token Extraction / Auth Middleware (Simplified for local multi-tenancy)
function getAuthUser(req: Request) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const token = authHeader.split(" ")[1];
  if (!token) return null;

  // Since it's a demo, the token is simply the encrypted or plain JSON representation:
  // "citizen-cnic" or "officer-govid"
  try {
    const decoded = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
    return decoded; // contains { id, role, name, department }
  } catch (e) {
    // Fallback: direct plain check
    if (token.startsWith("citizen:")) {
      return { id: token.split(":")[1], role: "citizen", name: "Muhammad Ali" };
    }
    if (token.startsWith("officer:")) {
      return { id: token.split(":")[1], role: "officer", name: "Officer Board", department: "Deputy Commissioner Office" };
    }
    return null;
  }
}

// Require Citizen Auth
function requireCitizen(req: Request, res: Response, next: NextFunction) {
  const user = getAuthUser(req);
  if (user && user.role === "citizen") {
    (req as any).user = user;
    next();
  } else {
    res.status(401).json({ error: "Unauthorized Citizen access" });
  }
}

// Require Officer Auth
function requireOfficer(req: Request, res: Response, next: NextFunction) {
  const user = getAuthUser(req);
  if (user && user.role === "officer") {
    (req as any).user = user;
    next();
  } else {
    res.status(401).json({ error: "Unauthorized Officer access" });
  }
}

// --- AUTH API ---
app.post("/api/auth/citizen/login", (req, res) => {
  const { cnic, password } = req.body;
  if (cnic === "11111-2222222-3" && password === "citizenPassword2027") {
    const userPayload = { id: cnic, role: "citizen", name: "Muhammad Ali" };
    const token = Buffer.from(JSON.stringify(userPayload)).toString("base64");
    logSystemActivity("Muhammad Ali", "citizen", "Login", `Signed in using CNIC ${cnic}`, "logins");
    return res.json({ token, user: userPayload });
  }
  return res.status(401).json({ error: "Invalid CNIC or password for 2027 Demo." });
});

app.post("/api/auth/officer/login", (req, res) => {
  const { govId, password } = req.body;
  if (govId === "DESC-MARDAN-001" && password === "adminPassword2027") {
    const userPayload = { id: govId, role: "officer", name: "Admin Officer Mardan", department: "Deputy Commissioner General Office" };
    const token = Buffer.from(JSON.stringify(userPayload)).toString("base64");
    logSystemActivity(govId, "officer", "Login", `Signed in using Gov-ID ${govId}`, "logins");
    return res.json({ token, user: userPayload });
  }
  return res.status(401).json({ error: "Invalid Gov-ID or password for 2027 Demo." });
});

// Post a login activity log from the frontend (for general session audit)
app.post("/api/services/activity", (req, res) => {
  const { actor, role, action, detail, type } = req.body;
  if (!actor || !role || !action || !detail) {
    return res.status(400).json({ error: "Missing required log fields" });
  }
  logSystemActivity(actor, role, action, detail, type || "system");
  res.json({ success: true });
});

// --- DATA API ---

// GET Applications
app.get("/api/data/applications", (req, res) => {
  const user = getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  if (user.role === "citizen") {
    // Only return citizen's own applications
    const filtered = applications.filter(app => app.cnic === user.id);
    return res.json(filtered);
  } else if (user.role === "officer") {
    return res.json(applications);
  }
  return res.status(403).json({ error: "Forbidden role" });
});

// POST Application (Submit New)
app.post("/api/data/applications", requireCitizen, (req, res) => {
  const user = (req as any).user;
  const { type, department, remarks } = req.body;

  if (!type || !department || !remarks) {
    return res.status(400).json({ error: "Type, department, and initial remarks are mandatory" });
  }

  const newApp: Application = {
    id: `APP-2027-${Math.floor(100 + Math.random() * 900).toString()}`,
    cnic: user.id,
    applicantName: user.name,
    type,
    status: "Submitted",
    date: new Date().toISOString().split("T")[0].replace("2026", "2027"),
    department,
    auditLog: [
      {
        by: user.name,
        action: "Submitted",
        remarks: remarks,
        date: new Date().toISOString().split("T")[0].replace("2026", "2027")
      }
    ]
  };

  applications.unshift(newApp);
  logSystemActivity(user.name, "citizen", "Application Submitted", `Filed new application for ${type} (${newApp.id})`, "applications");
  res.status(201).json(newApp);
});

// GET Complaints
app.get("/api/data/complaints", (req, res) => {
  const user = getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  if (user.role === "citizen") {
    // Only return citizen's own complaints
    const filtered = complaints.filter(cmp => cmp.cnic === user.id);
    return res.json(filtered);
  } else if (user.role === "officer") {
    return res.json(complaints);
  }
  return res.status(403).json({ error: "Forbidden role" });
});

// POST Complaint (Lodge New)
app.post("/api/data/complaints", requireCitizen, (req, res) => {
  const user = (req as any).user;
  const { category, title, description, location, remarks } = req.body;

  if (!category || !title || !description || !location || !remarks) {
    return res.status(400).json({ error: "Category, title, description, location and initial remarks are required." });
  }

  const newCmp: Complaint = {
    id: `CMP-2027-${Math.floor(100 + Math.random() * 900).toString()}`,
    cnic: user.id,
    complainantName: user.name,
    category,
    title,
    description,
    location,
    status: "Submitted",
    date: new Date().toISOString().split("T")[0].replace("2026", "2027"),
    auditLog: [
      {
        by: user.name,
        action: "Submitted",
        remarks: remarks,
        date: new Date().toISOString().split("T")[0].replace("2026", "2027")
      }
    ]
  };

  complaints.unshift(newCmp);
  logSystemActivity(user.name, "citizen", "Grievance Lodged", `Filed new complaint: ${title} (${newCmp.id})`, "complaints");
  res.status(201).json(newCmp);
});

// PATCH State Machine Update (Requires Remarks + Legal Transition)
app.patch("/api/data/cases/:id/status", requireOfficer, (req, res) => {
  const user = (req as any).user;
  const { id } = req.params;
  const { action, remarks, assignedTo } = req.body; // action: e.g. "Approve", "Reject", "Assign", "Resolve", "In-Progress"

  if (!action || !remarks || remarks.trim() === "") {
    return res.status(400).json({ error: "Status action and mandatory explanation remarks are required." });
  }

  // Find if it's an application or a complaint
  const appIndex = applications.findIndex(a => a.id === id);
  const cmpIndex = complaints.findIndex(c => c.id === id);

  const todayStr = new Date().toISOString().split("T")[0].replace("2026", "2027");

  if (appIndex !== -1) {
    const app = applications[appIndex];
    // State machine: Submitted -> Approved | Rejected
    if (app.status !== "Submitted") {
      return res.status(409).json({ error: `Cannot change status. Application is already in a final state: ${app.status}` });
    }

    if (action === "Approve") {
      app.status = "Approved";
    } else if (action === "Reject") {
      app.status = "Rejected";
    } else {
      return res.status(400).json({ error: "Invalid action for applications. Must be 'Approve' or 'Reject'" });
    }

    app.auditLog.push({
      by: user.id,
      action: app.status,
      remarks,
      date: todayStr
    });

    logSystemActivity(user.id, "officer", `Application ${app.status}`, `Application ${app.id} state updated to ${app.status}`, "applications");
    return res.json(app);
  }

  if (cmpIndex !== -1) {
    const cmp = complaints[cmpIndex];
    // State machine: Submitted -> Assigned -> In-Progress -> Resolved | Rejected
    const currentStatus = cmp.status;
    let targetStatus: Complaint["status"];

    if (action === "Assign") {
      if (currentStatus !== "Submitted") {
        return res.status(409).json({ error: "Can only assign a complaint that is in 'Submitted' state." });
      }
      if (!assignedTo) {
        return res.status(400).json({ error: "Assignment department is required." });
      }
      cmp.assignedTo = assignedTo;
      targetStatus = "Assigned";
    } else if (action === "In-Progress") {
      if (currentStatus !== "Assigned" && currentStatus !== "Submitted") {
        return res.status(409).json({ error: "Complaint can only enter 'In-Progress' from 'Assigned' or 'Submitted' state." });
      }
      targetStatus = "In-Progress";
    } else if (action === "Resolve") {
      if (currentStatus !== "In-Progress" && currentStatus !== "Assigned") {
        return res.status(409).json({ error: "Complaint can only be 'Resolved' if it is Assigned or In-Progress." });
      }
      targetStatus = "Resolved";
    } else if (action === "Reject") {
      if (currentStatus === "Resolved" || currentStatus === "Rejected") {
        return res.status(409).json({ error: "Complaint is already in a final state." });
      }
      targetStatus = "Rejected";
    } else {
      return res.status(400).json({ error: "Invalid action for complaints. Choose 'Assign', 'In-Progress', 'Resolve', or 'Reject'." });
    }

    cmp.status = targetStatus;
    cmp.auditLog.push({
      by: user.id,
      action: targetStatus,
      remarks,
      date: todayStr
    });

    logSystemActivity(user.id, "officer", `Grievance ${targetStatus}`, `Grievance ${cmp.id} state updated to ${targetStatus}`, "complaints");
    return res.json(cmp);
  }

  return res.status(404).json({ error: "Case file record not found" });
});

// POST Feedback (Submit rating for resolved grievances)
app.post("/api/data/feedback", requireCitizen, (req, res) => {
  const user = (req as any).user;
  const { caseId, rating, comment, title, caseType } = req.body;

  if (!caseId || !rating || !comment || !title || !caseType) {
    return res.status(400).json({ error: "Case ID, rating, comment, title, and case type are mandatory" });
  }

  const newFeedback: Feedback = {
    id: `FB-${Math.floor(100 + Math.random() * 900).toString()}`,
    caseId,
    caseType,
    title,
    rating: Number(rating),
    comment,
    user: user.name,
    timestamp: new Date().toISOString().replace("2026", "2027")
  };

  feedbacks.unshift(newFeedback);
  logSystemActivity(user.name, "citizen", "Feedback Submitted", `Submitted ${rating}-star review for ${caseId}`, "feedback");
  res.status(201).json(newFeedback);
});

// GET All Activity Logs (Officer View)
app.get("/api/services/activity", requireOfficer, (req, res) => {
  res.json(activityLogs);
});

// GET Citizen's Own Activity Logs
app.get("/api/services/activity/mine", requireCitizen, (req, res) => {
  const user = (req as any).user;
  // Filter activities containing citizen's name or pertaining to their submissions
  const mine = activityLogs.filter(log => log.actor === user.name || log.detail.includes(user.id));
  res.json(mine);
});

// GET Feedbacks List
app.get("/api/data/feedback", (req, res) => {
  res.json(feedbacks);
});


// --- GEMINI CHAT AI API ---
app.post("/api/gemini/chat", async (req, res) => {
  const { message, history } = req.body;

  if (!ai) {
    return res.json({
      text: "The Mardan Citizen Assistance AI is running in local offline standby mode (GEMINI_API_KEY not configured). How can I assist you with domicile certificates, marriage registers, arms licenses, or garbage collection complaints in Mardan today?"
    });
  }

  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }

  try {
    // Structure chat contents
    const contents: any[] = [];
    
    // Convert history into correct format for chats
    if (history && Array.isArray(history)) {
      history.forEach((h: any) => {
        contents.push({
          role: h.role === "user" ? "user" : "model",
          parts: [{ text: h.text }]
        });
      });
    }

    // Append current message
    contents.push({
      role: "user",
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: `You are the Official Mardan Citizen Assistance AI, representing the District e-governance service of Mardan, Khyber Pakhtunkhwa.
Your goal is to guide Mardan citizens in English, Urdu, or Pashto with their municipal and administrative inquiries.
Speak politely, professionally, and use humble local cultural gestures where appropriate.

Provide exact assistance on:
1. Application Procedures in Mardan:
   - Domicile Certificate (Requires: CNIC copy, Father's CNIC, Matric certificate, Form B, land ownership/proof of residence in Mardan, 3 passport pictures).
   - Birth Certificate (Requires: Hospital discharge certificate, vaccination record, Parents CNIC copies).
   - Marriage Certificate (Requires: Copy of Nikahnama, CNIC of bride, groom, and witnesses).
   - Arms License (Requires: Police verification, CNIC copy, security clearance form, Deputy Commissioner approval).
2. Grievance Categories & Redressal:
   - Water & Sanitation: Under WSSCM (Water & Sanitation Services Company Mardan).
   - Waste Management: Waste bin overflow, trash accumulation.
   - Street Lights: Electric repair crew assignments.
   - Road Repair: Potholes, street widening.
   - Encroachment: Illegal pushcarts, bazaar lane blockages.

If the user asks you to write or draft a complaint or letter, write a professional draft with placeholders (like [Your Name], [Mardan Locality]) addressing the Deputy Commissioner or WSSCM Supervisor.
Answer concisely. Avoid referencing internal database names, API URLs, or backend variables. All data is pinned to 2027.`
      }
    });

    return res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return res.status(500).json({ error: "Gemini server error: " + error.message });
  }
});


// Start Vite Dev Server Middleware or serve static files in production
async function run() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[DESC Citizen Portal] Full-Stack App running on port ${PORT}`);
  });
}

run();
