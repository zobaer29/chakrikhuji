"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BATCHES,
  INITIAL_CANDIDATES,
  INITIAL_CHAT_MESSAGES,
  INITIAL_COMPANY_PROFILE,
  INITIAL_RETENTION,
  INITIAL_TEAM,
} from "../data/companyData";

const CompanyWorkspaceContext = createContext(null);

function makeTimestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function isPersistedJobId(id) {
  return typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
}

export function CompanyWorkspaceProvider({ children, initialUser }) {
  const actorName = initialUser?.name || initialUser?.email || "Company Admin";
  const baseProfile = {
    ...INITIAL_COMPANY_PROFILE,
    name: initialUser?.companyName || initialUser?.name || "",
    contactEmail: initialUser?.email || "",
  };
  const [companyProfile, setCompanyProfile] = useState(baseProfile);
  const [retention, setRetention] = useState(INITIAL_RETENTION);
  const [team, setTeam] = useState(INITIAL_TEAM);
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState("");
  const [candidates, setCandidates] = useState(INITIAL_CANDIDATES);
  const [batches, setBatches] = useState(INITIAL_BATCHES);
  const [approvals, setApprovals] = useState(INITIAL_APPROVALS);
  const [chatMessages, setChatMessages] = useState(INITIAL_CHAT_MESSAGES);
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS);
  const pendingJobUpdatesRef = useRef(new Map());
  const jobPatchTimersRef = useRef(new Map());

  useEffect(() => {
    let active = true;
    const timers = jobPatchTimersRef.current;

    async function loadJobs() {
      try {
        const res = await fetch("/api/jobs", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load saved jobs.");
        }
        if (active && Array.isArray(data)) {
          setJobs(data);
          setJobsError("");
        }
      } catch (err) {
        if (active) {
          setJobsError(err?.message || "Could not load saved jobs from backend.");
        }
      } finally {
        if (active) {
          setJobsLoading(false);
        }
      }
    }

    loadJobs();
    return () => {
      active = false;
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const flushJobPatch = async (jobId) => {
    const existingTimer = jobPatchTimersRef.current.get(jobId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      jobPatchTimersRef.current.delete(jobId);
    }
    const payload = pendingJobUpdatesRef.current.get(jobId);
    if (!payload) return;
    pendingJobUpdatesRef.current.delete(jobId);

    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save job changes.");
      }
      setJobs((prev) => prev.map((job) => (job.id === jobId ? { ...job, ...data } : job)));
      setJobsError("");
    } catch (err) {
      setJobsError(err?.message || "Failed to sync job changes to backend.");
    }
  };

  const appendAuditLog = (entry) => {
    setAuditLogs((prev) => [
      {
        id: `log-${Date.now()}-${Math.floor(Math.random() * 90 + 10)}`,
        timestamp: makeTimestamp(),
        ...entry,
      },
      ...prev,
    ]);
  };

  const addJob = async (newJob) => {
    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newJob),
    });
    const data = await res.json();
    if (!res.ok) {
      const message = data?.error || "Failed to create job opening.";
      setJobsError(message);
      throw new Error(message);
    }
    const job = {
      ...data,
      id: data.id || data._id,
    };
    setJobs((prev) => [job, ...prev]);
    setJobsError("");
    appendAuditLog({
      category: "Criteria Version",
      actor: job.createdBy || actorName,
      actorType: "Human",
      action: `Created job role (${job.criteriaVersion})`,
      target: job.title,
      detail: `Saved to database. Shortlist limit ${job.shortlistLimit}, weights S${job.weights.skills}/E${job.weights.experience}/D${job.weights.domainFit}/C${job.weights.communication}.`,
      severity: "Version",
    });
    return job;
  };

  const updateJob = (jobId, updates, auditNote) => {
    setJobs((prev) =>
      prev.map((job) => (job.id === jobId ? { ...job, ...updates } : job)),
    );
    const targetJob = jobs.find((j) => j.id === jobId);
    if (auditNote && targetJob) {
      appendAuditLog({
        category: "Criteria Version",
        actor: targetJob.createdBy || actorName,
        actorType: "Human",
        action: auditNote.action,
        target: targetJob.title,
        detail: auditNote.detail,
        severity: "Version",
      });
    }
    if (isPersistedJobId(jobId)) {
      const prevPending = pendingJobUpdatesRef.current.get(jobId) || {};
      pendingJobUpdatesRef.current.set(jobId, { ...prevPending, ...updates });
      if (auditNote) {
        flushJobPatch(jobId);
      } else {
        const existingTimer = jobPatchTimersRef.current.get(jobId);
        if (existingTimer) clearTimeout(existingTimer);
        const timer = setTimeout(() => {
          flushJobPatch(jobId);
        }, 500);
        jobPatchTimersRef.current.set(jobId, timer);
      }
    }
  };

  const addBatchUpload = ({ name, jobId, files }) => {
    const nowLabel = makeTimestamp().slice(0, 16);
    const batchId = `batch-${Math.floor(Math.random() * 900 + 200)}`;
    const newCandidates = files.map((fileName, idx) => {
      const base = fileName.replace(/\.(pdf|docx?)$/i, "").replace(/[_-]+/g, " ").trim();
      const score = 70 + ((fileName.length * 7 + idx * 9) % 24);
      const isBoundary = score >= 78 && score <= 82;
      const isWarn = /scan|old|image/i.test(fileName);
      return {
        id: `cand-u-${Date.now()}-${idx}`,
        name: base || `Uploaded Candidate ${idx + 1}`,
        email: `${base.toLowerCase().replace(/[^a-z0-9]+/g, ".") || "candidate"}@example.com`,
        jobId,
        stage: "New",
        matchScore: score,
        boundaryFlag: isBoundary,
        experienceYears: 3 + (idx % 4),
        source: "Batch Upload",
        cvFile: fileName,
        fileFormat: fileName.toLowerCase().endsWith(".pdf") ? "PDF" : "DOCX",
        uploadedAt: nowLabel,
        parsingStatus: isWarn ? "Needs Attention" : "Parsed",
        parsingNote: isWarn
          ? "Low-contrast scan detected; please confirm extracted dates."
          : "Queued & parsed in demo preview mode.",
        location: "Dhaka",
        matchedSkills: ["JavaScript", "REST APIs", "Git"],
        missingSkills: ["TypeScript"],
        evidenceSnippets: [
          {
            section: "Demo Extraction",
            quote: `Preview snippet extracted locally from ${fileName} (no file leaves your browser).`,
            criterion: "Frontend Preview",
          },
        ],
        tags: isBoundary ? ["Boundary Group", "Batch Import"] : ["Batch Import"],
        scores: { skills: 4, experience: 3, domainFit: 4, communication: 4 },
        notes: [],
      };
    });

    const errorDetails = newCandidates
      .filter((c) => c.parsingStatus === "Needs Attention")
      .map((c) => ({
        file: c.cvFile,
        code: "PARSE_WARN_SCAN",
        message: "Demo parser detected image-heavy PDF layout. Review dates manually.",
      }));

    const batch = {
      id: batchId,
      name: name || `Uploaded Batch (${files.length} files)`,
      jobId,
      uploadedBy: actorName,
      uploadedAt: nowLabel,
      totalFiles: files.length,
      parsed: files.length - errorDetails.length,
      processing: 0,
      errors: errorDetails.length,
      status: errorDetails.length > 0 ? "Attention Needed" : "Completed",
      errorDetails,
    };

    setCandidates((prev) => [...newCandidates, ...prev]);
    setBatches((prev) => [batch, ...prev]);
    appendAuditLog({
      category: "Model & Agent",
      actor: "CV Parser Engine (v3.2)",
      actorType: "System",
      action: `Processed batch upload (${files.length} CVs)`,
      target: batch.name,
      detail: `${batch.parsed} parsed, ${batch.errors} warning(s). Preview stayed 100% client-side.`,
      severity: batch.errors > 0 ? "Warning" : "Info",
    });
  };

  const updateCandidateStage = (candidateId, nextStage, reason = "") => {
    const candidate = candidates.find((c) => c.id === candidateId);
    if (!candidate) return;
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidateId ? { ...c, stage: nextStage } : c)),
    );
    appendAuditLog({
      category: "Human Override",
      actor: actorName,
      actorType: "Human",
      action: `Moved stage: ${candidate.stage} → ${nextStage}`,
      target: candidate.name,
      detail:
        reason.trim() ||
        (candidate.boundaryFlag
          ? "Boundary-group human review completed."
          : "Manual reviewer stage decision."),
      severity: "Override",
    });
  };

  const updateCandidateDetails = (candidateId, updates) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidateId ? { ...c, ...updates } : c)),
    );
  };

  const addCandidateNote = (candidateId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setCandidates((prev) =>
      prev.map((c) =>
        c.id === candidateId
          ? {
              ...c,
              notes: [
                {
                  id: `n-${Date.now()}`,
                  author: actorName,
                  date: makeTimestamp().slice(0, 10),
                  text: trimmed,
                },
                ...c.notes,
              ],
            }
          : c,
      ),
    );
  };

  const resolveApproval = (approvalId, decision, note = "") => {
    const item = approvals.find((a) => a.id === approvalId);
    if (!item || item.status !== "Pending") return;
    setApprovals((prev) =>
      prev.map((a) =>
        a.id === approvalId
          ? { ...a, status: decision, resolvedAt: makeTimestamp().slice(0, 16), resolutionNote: note }
          : a,
      ),
    );
    if (decision === "Approved" && item.type === "Stage Update" && item.candidateId) {
      updateCandidateStage(
        item.candidateId,
        "Shortlisted",
        note || `Approved AI request #${item.id}.`,
      );
    }
    appendAuditLog({
      category: "Human Override",
      actor: actorName,
      actorType: "Human",
      action: `${decision} AI approval item`,
      target: item.title,
      detail: note.trim() || `${decision} from Approval Inbox (#${item.id}).`,
      severity: decision === "Approved" ? "Override" : "Notice",
    });
  };

  const queueApproval = (approval) => {
    const created = {
      id: `apr-${Math.floor(Math.random() * 900 + 100)}`,
      requestedBy: "Recruiter Copilot (v1.8)",
      requestedAt: makeTimestamp().slice(0, 16),
      status: "Pending",
      ...approval,
    };
    setApprovals((prev) => [created, ...prev]);
    appendAuditLog({
      category: "Model & Agent",
      actor: "Recruiter Copilot (v1.8)",
      actorType: "AI",
      action: `Queued ${created.type.toLowerCase()} for approval`,
      target: created.title,
      detail: `Created #${created.id}. Requires human approval before execution.`,
      severity: "Info",
    });
    return created;
  };

  const sendChatMessage = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const nowTime = makeTimestamp().slice(11, 16);
    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      timestamp: nowTime,
      text: trimmed,
      citations: [],
    };

    const lower = trimmed.toLowerCase();
    let replyText =
      "I checked your active workspace snapshot. There are currently " +
      `${jobs.filter((j) => j.status === "Active").length} active roles, ` +
      `${candidates.filter((c) => c.boundaryFlag && c.stage !== "Shortlisted" && c.stage !== "Rejected").length} borderline candidates awaiting human review, and ` +
      `${approvals.filter((a) => a.status === "Pending").length} pending approval items. Would you like me to queue an email draft or stage recommendation for review?`;
    let citations = ["Workspace Snapshot", "Human Approval Guardrail"];

    if (lower.includes("boundary") || lower.includes("fair")) {
      const boundaryList = candidates
        .filter((c) => c.boundaryFlag && c.stage !== "Shortlisted" && c.stage !== "Rejected")
        .map((c) => `${c.name} (${c.matchScore}%)`)
        .join(", ");
      replyText = boundaryList
        ? `These candidates sit inside the ±${retention.boundaryBufferMargin}% boundary buffer and are protected from auto-rejection: ${boundaryList}. Reviewers should inspect cited CV snippets before deciding.`
        : "No unresolved candidates remain inside the boundary buffer right now.";
      citations = [`Boundary Margin ±${retention.boundaryBufferMargin}%`, "Review Queue"];
    } else if (lower.includes("email") || lower.includes("invite") || lower.includes("schedule")) {
      const target = candidates.find((c) => c.stage === "Shortlisted") ?? candidates[0];
      replyText = `I drafted an interview invitation email for ${target.name} and placed it in the Approval Inbox. No external message will be sent until a human clicks Approve.`;
      citations = [`${target.name}`, "Approval Inbox"];
      queueApproval({
        type: "Email Draft",
        title: `Send interview invitation to ${target.name}`,
        role: jobs.find((j) => j.id === target.jobId)?.title ?? "Open Role",
        candidateId: target.id,
        candidateName: target.name,
        priority: "Medium",
        impact: "Sends candidate email only after human sign-off.",
        preview: `Subject: Next steps at ${companyProfile.name}\n\nHi ${target.name}, thank you for applying! Our hiring team reviewed your profile and would like to schedule an introductory conversation.`,
      });
    } else if (lower.includes("report") || lower.includes("stage") || lower.includes("metric")) {
      replyText =
        "Current aggregate workflow data shows median time-in-review of 2.1 days (target: 3.0 days) and 1.6 days for boundary human checks. Reports intentionally exclude all demographic or sensitive traits.";
      citations = ["Workflow Reports", "Privacy Policy"];
    }

    const aiMsg = {
      id: `msg-a-${Date.now() + 1}`,
      role: "assistant",
      timestamp: nowTime,
      text: replyText,
      citations,
    };
    setChatMessages((prev) => [...prev, userMsg, aiMsg]);
  };

  const updateCompanyProfile = (updates) => {
    setCompanyProfile((prev) => ({ ...prev, ...updates }));
    appendAuditLog({
      category: "Criteria Version",
      actor: actorName,
      actorType: "Human",
      action: "Updated company profile details",
      target: updates.name ?? companyProfile.name,
      detail: "Organization metadata saved in frontend preview workspace.",
      severity: "Info",
    });
  };

  const updateRetention = (updates) => {
    setRetention((prev) => ({ ...prev, ...updates }));
    appendAuditLog({
      category: "Criteria Version",
      actor: actorName,
      actorType: "Human",
      action: "Updated retention & fairness policy",
      target: "Workspace Settings",
      detail: "Adjusted retention window or human-in-the-loop guardrail preferences.",
      severity: "Version",
    });
  };

  const addTeamMember = (member) => {
    const created = {
      id: `tm-${Date.now()}`,
      status: "Invited",
      lastActive: "Pending invite",
      ...member,
    };
    setTeam((prev) => [...prev, created]);
    appendAuditLog({
      category: "Human Override",
      actor: actorName,
      actorType: "Human",
      action: `Invited team member (${created.role})`,
      target: created.email,
      detail: `Assigned to ${created.assignedJobs.length} role(s). Demo invite only.`,
      severity: "Info",
    });
  };

  const updateTeamMemberRole = (memberId, role) => {
    const member = team.find((m) => m.id === memberId);
    if (!member) return;
    setTeam((prev) => prev.map((m) => (m.id === memberId ? { ...m, role } : m)));
    appendAuditLog({
      category: "Human Override",
      actor: actorName,
      actorType: "Human",
      action: `Changed team role: ${member.role} → ${role}`,
      target: member.name,
      detail: "Updated reviewer permissions in Company & Team Settings.",
      severity: "Info",
    });
  };

  const removeTeamMember = (memberId) => {
    const member = team.find((m) => m.id === memberId);
    if (!member) return;
    setTeam((prev) => prev.filter((m) => m.id !== memberId));
    appendAuditLog({
      category: "Human Override",
      actor: actorName,
      actorType: "Human",
      action: "Removed team member",
      target: member.name,
      detail: "Revoked preview workspace access.",
      severity: "Warning",
    });
  };

  const resetDemoData = () => {
    setCompanyProfile(baseProfile);
    setRetention(INITIAL_RETENTION);
    setTeam(INITIAL_TEAM);
    setCandidates(INITIAL_CANDIDATES);
    setBatches(INITIAL_BATCHES);
    setApprovals(INITIAL_APPROVALS);
    setChatMessages(INITIAL_CHAT_MESSAGES);
    setAuditLogs(INITIAL_AUDIT_LOGS);
  };

  return (
    <CompanyWorkspaceContext.Provider
      value={{
        companyProfile,
        retention,
        team,
        jobs,
        jobsLoading,
        jobsError,
        candidates,
        batches,
        approvals,
        chatMessages,
        auditLogs,
        addJob,
        updateJob,
        addBatchUpload,
        updateCandidateStage,
        updateCandidateDetails,
        addCandidateNote,
        resolveApproval,
        queueApproval,
        sendChatMessage,
        updateCompanyProfile,
        updateRetention,
        addTeamMember,
        updateTeamMemberRole,
        removeTeamMember,
        resetDemoData,
      }}
    >
      {children}
    </CompanyWorkspaceContext.Provider>
  );
}

export function useCompanyWorkspace() {
  const ctx = useContext(CompanyWorkspaceContext);
  if (!ctx) {
    throw new Error("useCompanyWorkspace must be used inside CompanyWorkspaceProvider");
  }
  return ctx;
}
