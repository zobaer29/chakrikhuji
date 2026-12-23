"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { INITIAL_COMPANY_PROFILE, INITIAL_RETENTION } from "../data/companyData";

const CompanyWorkspaceContext = createContext(null);

function isObjectId(id) {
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
  const [team, setTeam] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [batches, setBatches] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const pendingJobUpdatesRef = useRef(new Map());
  const jobPatchTimersRef = useRef(new Map());

  const prependAudit = (entry) => {
    if (!entry) return;
    setAuditLogs((prev) => [entry, ...prev]);
  };

  useEffect(() => {
    let active = true;
    const timers = jobPatchTimersRef.current;

    async function loadWorkspace() {
      try {
        const res = await fetch("/api/company/workspace", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load company workspace.");
        }
        if (!active) return;
        if (data.companyProfile) setCompanyProfile(data.companyProfile);
        if (data.retention) setRetention(data.retention);
        if (Array.isArray(data.team)) setTeam(data.team);
        if (Array.isArray(data.jobs)) setJobs(data.jobs);
        if (Array.isArray(data.candidates)) setCandidates(data.candidates);
        if (Array.isArray(data.batches)) setBatches(data.batches);
        if (Array.isArray(data.approvals)) setApprovals(data.approvals);
        if (Array.isArray(data.chatMessages)) setChatMessages(data.chatMessages);
        if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
        setJobsError("");
      } catch (err) {
        if (active) {
          setJobsError(err?.message || "Could not load workspace from backend.");
        }
      } finally {
        if (active) setJobsLoading(false);
      }
    }

    loadWorkspace();
    return () => {
      active = false;
      for (const timer of timers.values()) clearTimeout(timer);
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
    const job = { ...data, id: data.id || data._id };
    setJobs((prev) => [job, ...prev]);
    setJobsError("");
    prependAudit({
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString().replace("T", " ").slice(0, 19),
      category: "Criteria Version",
      actor: job.createdBy || actorName,
      actorType: "Human",
      action: `Created job role (${job.criteriaVersion})`,
      target: job.title,
      detail: `Saved to database. Shortlist limit ${job.shortlistLimit}.`,
      severity: "Version",
    });
    return job;
  };

  const updateJob = (jobId, updates, auditNote) => {
    setJobs((prev) => prev.map((job) => (job.id === jobId ? { ...job, ...updates } : job)));
    if (!isObjectId(jobId)) return;
    const prevPending = pendingJobUpdatesRef.current.get(jobId) || {};
    pendingJobUpdatesRef.current.set(jobId, {
      ...prevPending,
      ...updates,
      ...(auditNote ? { auditNote } : {}),
    });
    if (auditNote) {
      flushJobPatch(jobId);
    } else {
      const existingTimer = jobPatchTimersRef.current.get(jobId);
      if (existingTimer) clearTimeout(existingTimer);
      const timer = setTimeout(() => flushJobPatch(jobId), 500);
      jobPatchTimersRef.current.set(jobId, timer);
    }
  };

  const addBatchUpload = async ({ name, jobId, files }) => {
    try {
      const res = await fetch("/api/company/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, jobId, files }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to process batch upload.");
      if (Array.isArray(data.candidates)) {
        setCandidates((prev) => [...data.candidates, ...prev]);
      }
      if (data.batch) setBatches((prev) => [data.batch, ...prev]);
      prependAudit(data.auditLog);
      setJobsError("");
    } catch (err) {
      setJobsError(err?.message || "Batch upload failed.");
    }
  };

  const updateCandidateStage = async (candidateId, nextStage, reason = "") => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidateId ? { ...c, stage: nextStage } : c)),
    );
    if (!isObjectId(candidateId)) return;
    try {
      const res = await fetch(`/api/company/candidates/${encodeURIComponent(candidateId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: nextStage, reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to update candidate stage.");
      if (data.candidate) {
        setCandidates((prev) =>
          prev.map((c) => (c.id === candidateId ? data.candidate : c)),
        );
      }
      prependAudit(data.auditLog);
      setJobsError("");
    } catch (err) {
      setJobsError(err?.message || "Failed to save stage change.");
    }
  };

  const updateCandidateDetails = async (candidateId, updates) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidateId ? { ...c, ...updates } : c)),
    );
    if (!isObjectId(candidateId)) return;
    try {
      const res = await fetch(`/api/company/candidates/${encodeURIComponent(candidateId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to update candidate details.");
      if (data.candidate) {
        setCandidates((prev) =>
          prev.map((c) => (c.id === candidateId ? data.candidate : c)),
        );
      }
    } catch (err) {
      setJobsError(err?.message || "Failed to update candidate details.");
    }
  };

  const addCandidateNote = async (candidateId, text) => {
    const trimmed = text.trim();
    if (!trimmed || !isObjectId(candidateId)) return;
    try {
      const res = await fetch(
        `/api/company/candidates/${encodeURIComponent(candidateId)}/notes`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: trimmed }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save note.");
      if (data.candidate) {
        setCandidates((prev) =>
          prev.map((c) => (c.id === candidateId ? data.candidate : c)),
        );
      }
    } catch (err) {
      setJobsError(err?.message || "Failed to add candidate note.");
    }
  };

  const resolveApproval = async (approvalId, decision, note = "") => {
    if (!isObjectId(approvalId)) return;
    try {
      const res = await fetch(`/api/company/approvals/${encodeURIComponent(approvalId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to resolve approval.");
      if (data.approval) {
        setApprovals((prev) =>
          prev.map((a) => (a.id === approvalId ? data.approval : a)),
        );
      }
      if (decision === "Approved" && data.approval?.type === "Stage Update" && data.approval?.candidateId) {
        setCandidates((prev) =>
          prev.map((c) =>
            c.id === data.approval.candidateId ? { ...c, stage: "Shortlisted" } : c,
          ),
        );
      }
      prependAudit(data.auditLog);
      setJobsError("");
    } catch (err) {
      setJobsError(err?.message || "Failed to resolve approval item.");
    }
  };

  const queueApproval = async (approval) => {
    try {
      const res = await fetch("/api/company/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(approval),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to queue approval.");
      if (data.approval) setApprovals((prev) => [data.approval, ...prev]);
      prependAudit(data.auditLog);
      return data.approval;
    } catch (err) {
      setJobsError(err?.message || "Failed to queue approval item.");
      return null;
    }
  };

  const sendChatMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    try {
      const res = await fetch("/api/company/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to send message.");
      if (Array.isArray(data.messages)) {
        setChatMessages((prev) => [...prev, ...data.messages]);
      }
      if (data.approval) {
        setApprovals((prev) => [data.approval, ...prev]);
      }
    } catch (err) {
      setJobsError(err?.message || "Failed to send message.");
    }
  };

  const updateCompanyProfile = async (updates) => {
    setCompanyProfile((prev) => ({ ...prev, ...updates }));
    try {
      const res = await fetch("/api/company/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save company profile.");
      if (data.companyProfile) setCompanyProfile(data.companyProfile);
      prependAudit(data.auditLog);
      setJobsError("");
    } catch (err) {
      setJobsError(err?.message || "Failed to save company profile.");
    }
  };

  const updateRetention = async (updates) => {
    setRetention((prev) => ({ ...prev, ...updates }));
    try {
      const res = await fetch("/api/company/retention", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save retention settings.");
      if (data.retention) setRetention(data.retention);
      prependAudit(data.auditLog);
      setJobsError("");
    } catch (err) {
      setJobsError(err?.message || "Failed to save retention settings.");
    }
  };

  const addTeamMember = async (member) => {
    try {
      const res = await fetch("/api/company/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(member),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to invite team member.");
      if (data.member) setTeam((prev) => [...prev, data.member]);
      prependAudit(data.auditLog);
    } catch (err) {
      setJobsError(err?.message || "Failed to invite team member.");
    }
  };

  const updateTeamMemberRole = async (memberId, role) => {
    if (!isObjectId(memberId)) return;
    try {
      const res = await fetch(`/api/company/team/${encodeURIComponent(memberId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to update team role.");
      if (data.member) {
        setTeam((prev) => prev.map((m) => (m.id === memberId ? data.member : m)));
      }
      prependAudit(data.auditLog);
    } catch (err) {
      setJobsError(err?.message || "Failed to update team role.");
    }
  };

  const removeTeamMember = async (memberId) => {
    if (!isObjectId(memberId)) return;
    try {
      const res = await fetch(`/api/company/team/${encodeURIComponent(memberId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to remove team member.");
      setTeam((prev) => prev.filter((m) => m.id !== memberId));
      prependAudit(data.auditLog);
    } catch (err) {
      setJobsError(err?.message || "Failed to remove team member.");
    }
  };

  const resetDemoData = () => {
    setCompanyProfile(baseProfile);
    setRetention(INITIAL_RETENTION);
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
