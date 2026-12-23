"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { INITIAL_PREFERENCES, INITIAL_PROFILE } from "../data/seekerData";

const SeekerWorkspaceContext = createContext(null);

function isObjectId(id) {
  return typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
}

export function SeekerWorkspaceProvider({ children, initialUser }) {
  const baseProfile = {
    ...INITIAL_PROFILE,
    fullName: initialUser?.name || "",
    email: initialUser?.email || "",
  };

  const [profile, setProfile] = useState(baseProfile);
  const [cvs, setCvs] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [bulletSuggestions, setBulletSuggestions] = useState([]);
  const [roadmap, setRoadmap] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [preferences, setPreferences] = useState(INITIAL_PREFERENCES);
  const [deletionRequested, setDeletionRequestedState] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadWorkspace() {
      try {
        const res = await fetch("/api/seeker/workspace", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load seeker workspace.");
        }
        if (!active) return;
        if (data.profile) setProfile(data.profile);
        if (data.preferences) setPreferences(data.preferences);
        if (typeof data.deletionRequested === "boolean") {
          setDeletionRequestedState(data.deletionRequested);
        }
        if (Array.isArray(data.cvs)) setCvs(data.cvs);
        if (Array.isArray(data.jobs)) setJobs(data.jobs);
        if (Array.isArray(data.applications)) setApplications(data.applications);
        if (Array.isArray(data.bulletSuggestions)) setBulletSuggestions(data.bulletSuggestions);
        if (Array.isArray(data.roadmap)) setRoadmap(data.roadmap);
        if (Array.isArray(data.reminders)) setReminders(data.reminders);
        if (Array.isArray(data.chatMessages)) setChatMessages(data.chatMessages);
        setError("");
      } catch (err) {
        if (active) {
          setError(err?.message || "Could not load workspace from backend.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadWorkspace();
    return () => {
      active = false;
    };
  }, []);

  const toggleSaveJob = async (jobId) => {
    setJobs((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, saved: !j.saved } : j)),
    );
    try {
      const res = await fetch(`/api/seeker/jobs/${encodeURIComponent(jobId)}/save`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save job.");
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, saved: Boolean(data.saved) } : j)),
      );
    } catch (err) {
      setError(err?.message || "Failed to update saved job.");
    }
  };

  const applyToJob = async (jobId) => {
    const job = jobs.find((j) => j.id === jobId);
    if (!job || job.applied) return;
    try {
      const res = await fetch("/api/seeker/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to apply to job.");
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, applied: true } : j)),
      );
      setApplications((prev) => [data, ...prev]);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to submit application.");
    }
  };

  const withdrawApplication = async (appId) => {
    const app = applications.find((a) => a.id === appId);
    if (!app) return;
    if (!isObjectId(appId)) {
      setApplications((prev) => prev.filter((a) => a.id !== appId));
      return;
    }
    try {
      const res = await fetch(`/api/seeker/applications/${encodeURIComponent(appId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to withdraw application.");
      setApplications((prev) => prev.filter((a) => a.id !== appId));
      setJobs((prev) =>
        prev.map((j) => (j.id === app.jobId ? { ...j, applied: false } : j)),
      );
    } catch (err) {
      setError(err?.message || "Failed to withdraw application.");
    }
  };

  const updateProfile = async (updates) => {
    setProfile((prev) => ({ ...prev, ...updates }));
    try {
      const res = await fetch("/api/seeker/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save profile.");
      if (data.profile) setProfile(data.profile);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to save profile.");
    }
  };

  const uploadCvVersion = async (fileName, sizeLabel = "—") => {
    try {
      const res = await fetch("/api/seeker/cvs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName, size: sizeLabel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save CV version.");
      setCvs((prev) => [data, ...prev.map((c) => ({ ...c, status: "Archived" }))]);
      return data;
    } catch (err) {
      setError(err?.message || "Failed to save CV version.");
      return null;
    }
  };

  const setActiveCv = async (cvId) => {
    setCvs((prev) =>
      prev.map((c) => ({
        ...c,
        status: c.id === cvId ? "Active" : "Archived",
      })),
    );
    if (!isObjectId(cvId)) return;
    try {
      const res = await fetch(`/api/seeker/cvs/${encodeURIComponent(cvId)}/activate`, {
        method: "PATCH",
      });
      if (!res.ok) throw new Error("Failed to set active CV.");
    } catch (err) {
      setError(err?.message || "Failed to update active CV.");
    }
  };

  const resolveCvCorrection = (cvId, correctionId, accepted) => {
    setCvs((prev) =>
      prev.map((c) =>
        c.id === cvId
          ? {
              ...c,
              corrections: (c.corrections || []).map((cor) =>
                cor.id === correctionId ? { ...cor, resolved: true, accepted } : cor,
              ),
            }
          : c,
      ),
    );
  };

  const updateBulletStatus = (bulletId, status) => {
    setBulletSuggestions((prev) =>
      prev.map((b) => (b.id === bulletId ? { ...b, status } : b)),
    );
  };

  const updateRoadmapStatus = async (itemId, status) => {
    setRoadmap((prev) =>
      prev.map((r) => (r.id === itemId ? { ...r, status } : r)),
    );
    if (!isObjectId(itemId)) return;
    try {
      const res = await fetch(`/api/seeker/roadmap/${encodeURIComponent(itemId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update roadmap item.");
    } catch (err) {
      setError(err?.message || "Failed to update roadmap status.");
    }
  };

  const addRoadmapItem = async (item) => {
    try {
      const res = await fetch("/api/seeker/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to add roadmap item.");
      setRoadmap((prev) => [data, ...prev]);
    } catch (err) {
      setError(err?.message || "Failed to add roadmap item.");
    }
  };

  const addReminder = async (reminder) => {
    try {
      const res = await fetch("/api/seeker/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reminder),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to add reminder.");
      setReminders((prev) => [data, ...prev]);
    } catch (err) {
      setError(err?.message || "Failed to add reminder.");
    }
  };

  const toggleReminder = async (reminderId) => {
    const target = reminders.find((r) => r.id === reminderId);
    const nextDone = target ? !target.done : true;
    setReminders((prev) =>
      prev.map((r) => (r.id === reminderId ? { ...r, done: nextDone } : r)),
    );
    if (!isObjectId(reminderId)) return;
    try {
      const res = await fetch(`/api/seeker/reminders/${encodeURIComponent(reminderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: nextDone }),
      });
      if (!res.ok) throw new Error("Failed to update reminder.");
    } catch (err) {
      setError(err?.message || "Failed to update reminder.");
    }
  };

  const deleteReminder = async (reminderId) => {
    setReminders((prev) => prev.filter((r) => r.id !== reminderId));
    if (!isObjectId(reminderId)) return;
    try {
      const res = await fetch(`/api/seeker/reminders/${encodeURIComponent(reminderId)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete reminder.");
    } catch (err) {
      setError(err?.message || "Failed to delete reminder.");
    }
  };

  const sendChatMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    try {
      const res = await fetch("/api/seeker/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to send message.");
      if (Array.isArray(data.messages)) {
        setChatMessages((prev) => [...prev, ...data.messages]);
      }
      if (data.reminder) {
        setReminders((prev) => [data.reminder, ...prev]);
      }
    } catch (err) {
      setError(err?.message || "Failed to send chat message.");
    }
  };

  const updatePreferences = async (updates) => {
    setPreferences((prev) => ({ ...prev, ...updates }));
    try {
      const res = await fetch("/api/seeker/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save preferences.");
      if (data.preferences) setPreferences(data.preferences);
    } catch (err) {
      setError(err?.message || "Failed to save preferences.");
    }
  };

  const setDeletionRequested = async (requested) => {
    setDeletionRequestedState(Boolean(requested));
    try {
      await fetch("/api/seeker/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deletionRequested: Boolean(requested) }),
      });
    } catch (err) {
      setError(err?.message || "Failed to update deletion request.");
    }
  };

  const deleteCvFile = async (cvId) => {
    setCvs((prev) => {
      const remaining = prev.filter((c) => c.id !== cvId);
      if (remaining.length > 0 && !remaining.some((c) => c.status === "Active")) {
        remaining[0] = { ...remaining[0], status: "Active" };
      }
      return remaining;
    });
    if (!isObjectId(cvId)) return;
    try {
      const res = await fetch(`/api/seeker/cvs/${encodeURIComponent(cvId)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete CV.");
    } catch (err) {
      setError(err?.message || "Failed to delete CV.");
    }
  };

  const resetDemoData = () => {
    setProfile(baseProfile);
    setPreferences(INITIAL_PREFERENCES);
  };

  return (
    <SeekerWorkspaceContext.Provider
      value={{
        profile,
        cvs,
        jobs,
        applications,
        bulletSuggestions,
        roadmap,
        reminders,
        chatMessages,
        preferences,
        deletionRequested,
        loading,
        error,
        toggleSaveJob,
        applyToJob,
        withdrawApplication,
        updateProfile,
        uploadCvVersion,
        setActiveCv,
        resolveCvCorrection,
        updateBulletStatus,
        updateRoadmapStatus,
        addRoadmapItem,
        addReminder,
        toggleReminder,
        deleteReminder,
        sendChatMessage,
        updatePreferences,
        deleteCvFile,
        setDeletionRequested,
        resetDemoData,
      }}
    >
      {children}
    </SeekerWorkspaceContext.Provider>
  );
}

export function useSeekerWorkspace() {
  const ctx = useContext(SeekerWorkspaceContext);
  if (!ctx) {
    throw new Error("useSeekerWorkspace must be used inside SeekerWorkspaceProvider");
  }
  return ctx;
}
