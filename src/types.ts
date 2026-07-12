export interface AuditLogEntry {
  by: string;
  action: string;
  remarks: string;
  date: string;
}

export interface Application {
  id: string;
  cnic: string;
  applicantName: string;
  type: string;
  status: "Submitted" | "Approved" | "Rejected";
  date: string;
  department: string;
  auditLog: AuditLogEntry[];
}

export interface Complaint {
  id: string;
  cnic: string;
  complainantName: string;
  category: string;
  title: string;
  description: string;
  location: string;
  status: "Submitted" | "Assigned" | "In-Progress" | "Resolved" | "Rejected";
  assignedTo?: string;
  date: string;
  auditLog: AuditLogEntry[];
}

export interface ActivityLog {
  id: string;
  actor: string;
  role: "citizen" | "officer" | "system";
  action: string;
  detail: string;
  timestamp: string;
  type: "applications" | "complaints" | "logins" | "feedback" | "system";
}

export interface Feedback {
  id: string;
  caseId: string;
  caseType: "application" | "complaint";
  title: string;
  rating: number;
  comment: string;
  user: string;
  timestamp: string;
}

export interface PodState {
  name: string;
  status: "UP" | "DOWN" | "RECOVERING";
  role: string;
  restarts: number;
}
