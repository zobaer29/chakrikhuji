"use client";

import { createContext, useContext, useState } from "react";
import {
  INITIAL_APPLICATIONS,
  INITIAL_BULLET_SUGGESTIONS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_CVS,
  INITIAL_JOBS,
  INITIAL_PREFERENCES,
  INITIAL_PROFILE,
  INITIAL_REMINDERS,
  INITIAL_ROADMAP,
} from "../data/seekerData";

const SeekerWorkspaceContext = createContext(null);

function nowDate() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function nowTime() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function SeekerWorkspaceProvider({ children, initialUser }) {
  const baseProfile = {
    ...INITIAL_PROFILE,
    fullName: initialUser?.name || "",
    email: initialUser?.email || "",
  };
  const [profile, setProfile] = useState(baseProfile);
  const [cvs, setCvs] = useState(INITIAL_CVS);
  const [jobs, setJobs] = useState(INITIAL_JOBS);
  const [applications, setApplications] = useState(INITIAL_APPLICATIONS);
  const [bulletSuggestions, setBulletSuggestions] = useState(INITIAL_BULLET_SUGGESTIONS);
  const [roadmap, setRoadmap] = useState(INITIAL_ROADMAP);
  const [reminders, setReminders] = useState(INITIAL_REMINDERS);
  const [chatMessages, setChatMessages] = useState(INITIAL_CHAT_MESSAGES);
  const [preferences, setPreferences] = useState(INITIAL_PREFERENCES);
  const [deletionRequested, setDeletionRequested] = useState(false);

  const toggleSaveJob = (jobId) => {
    setJobs((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, saved: !j.saved } : j)),
    );
  };

  const applyToJob = (jobId) => {
    const job = jobs.find((j) => j.id === jobId);
    if (!job || job.applied) return;
    const activeCv = cvs.find((c) => c.status === "Active") ?? cvs[0];
    setJobs((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, applied: true } : j)),
    );
    setApplications((prev) => [
      {
        id: `app-${Date.now()}`,
        jobId: job.id,
        role: job.title,
        company: job.company,
        stage: "Applied",
        appliedDate: nowDate(),
        lastUpdate: nowDate(),
        cvVersion: activeCv?.version ?? "v1.0",
        matchScore: job.matchScore,
        note: "Submitted via frontend preview workspace.",
        updates: [
          {
            date: nowDate(),
            label: `Application submitted with ${activeCv?.version ?? "v1.0"} (${activeCv?.format ?? "PDF"})`,
          },
        ],
      },
      ...prev,
    ]);
  };

  const withdrawApplication = (appId) => {
    const app = applications.find((a) => a.id === appId);
    if (!app) return;
    setApplications((prev) => prev.filter((a) => a.id !== appId));
    setJobs((prev) =>
      prev.map((j) => (j.id === app.jobId ? { ...j, applied: false } : j)),
    );
  };

  const updateProfile = (updates) => {
    setProfile((prev) => ({ ...prev, ...updates }));
  };

  const uploadCvVersion = (fileName, sizeLabel = "340 KB") => {
    const nextNum = cvs.length + 1;
    const isDocx = /\.docx?$/i.test(fileName);
    const created = {
      id: `cv-${Date.now()}`,
      version: `v${nextNum}.0`,
      fileName,
      format: isDocx ? "DOCX" : "PDF",
      size: sizeLabel,
      uploadedAt: `${nowDate()} ${nowTime()}`,
      status: "Active",
      atsScore: 84,
      parsingStatus: "Parsed",
      parsedNote: "Parsed locally in browser preview (no file uploaded to server).",
      corrections: [
        {
          id: `cor-${Date.now()}`,
          field: "Location Format",
          extracted: "Dhaka, BD",
          corrected: "Banani, Dhaka",
          resolved: false,
        },
      ],
    };
    setCvs((prev) => [
      created,
      ...prev.map((c) => ({ ...c, status: "Archived" })),
    ]);
    return created;
  };

  const setActiveCv = (cvId) => {
    setCvs((prev) =>
      prev.map((c) => ({
        ...c,
        status: c.id === cvId ? "Active" : "Archived",
      })),
    );
  };

  const resolveCvCorrection = (cvId, correctionId, accepted) => {
    setCvs((prev) =>
      prev.map((c) =>
        c.id === cvId
          ? {
              ...c,
              corrections: c.corrections.map((cor) =>
                cor.id === correctionId
                  ? { ...cor, resolved: true, accepted }
                  : cor,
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

  const updateRoadmapStatus = (itemId, status) => {
    setRoadmap((prev) =>
      prev.map((r) => (r.id === itemId ? { ...r, status } : r)),
    );
  };

  const addRoadmapItem = (item) => {
    setRoadmap((prev) => [
      {
        id: `rm-${Date.now()}`,
        status: "Not Started",
        ...item,
      },
      ...prev,
    ]);
  };

  const addReminder = (reminder) => {
    setReminders((prev) => [
      {
        id: `rem-${Date.now()}`,
        done: false,
        ...reminder,
      },
      ...prev,
    ]);
  };

  const toggleReminder = (reminderId) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === reminderId ? { ...r, done: !r.done } : r)),
    );
  };

  const deleteReminder = (reminderId) => {
    setReminders((prev) => prev.filter((r) => r.id !== reminderId));
  };

  const sendChatMessage = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const t = nowTime();
    const userMsg = {
      id: `sm-u-${Date.now()}`,
      role: "user",
      timestamp: t,
      text: trimmed,
      citations: [],
    };
    const lower = trimmed.toLowerCase();
    const activeCv = cvs.find((c) => c.status === "Active") ?? cvs[0];
    let reply =
      `I checked your profile${profile.targetRole ? ` (${profile.targetRole})` : ""} and ${activeCv ? `active CV ${activeCv.version} (ATS ${activeCv.atsScore}%)` : "no uploaded CV yet"}. ` +
      `You have ${applications.length} tracked applications and ${roadmap.filter((r) => r.status === "In Progress").length} skills currently in progress. Ask about CV improvements, interview prep, or reminders!`;
    let citations = [activeCv ? `CV ${activeCv.version}` : "Profile", "Workspace Snapshot"];

    if (lower.includes("interview") || lower.includes("prep") || lower.includes("question")) {
      reply =
        "For upcoming interviews, lead with quantified impact from your real experience and walk through concrete engineering or product trade-offs. Add experience entries in your Profile to tailor guidance.";
      citations = ["Interview Prep"];
    } else if (lower.includes("cv") || lower.includes("ats") || lower.includes("bullet")) {
      const pending = bulletSuggestions.filter((b) => b.status === "Pending").length;
      reply = activeCv
        ? `Your active CV (${activeCv.version}) scores ${activeCv.atsScore}% for ATS readiness. There are ${pending} pending bullet rewrite suggestions waiting for your review in CV Analyzer—nothing changes until you approve them.`
        : "Upload a CV in your Profile first so we can check ATS readiness and suggest bullet improvements.";
      citations = ["CV Analyzer", `${pending} Pending rewrites`];
    } else if (lower.includes("reminder") || lower.includes("follow")) {
      reply =
        "I added a follow-up reminder to your list for this week so you stay on top of your pending recruiter responses.";
      citations = ["Reminders updated"];
      addReminder({
        title: `Follow up: ${trimmed.slice(0, 48)}`,
        dueDate: nowDate(),
        tag: "Follow-up",
      });
    } else if (lower.includes("skill") || lower.includes("roadmap") || lower.includes("gap")) {
      const gaps = roadmap.filter((r) => r.status !== "Completed").map((r) => r.skill).slice(0, 3);
      reply = `Your highest-leverage remaining roadmap items are: ${gaps.join(", ")}. Working through the roadmap.sh paths on the Skill Roadmap tab will strengthen your fit for Senior Frontend roles.`;
      citations = ["Skill Roadmap", "roadmap.sh"];
    }

    const aiMsg = {
      id: `sm-a-${Date.now() + 1}`,
      role: "assistant",
      timestamp: t,
      text: reply,
      citations,
    };
    setChatMessages((prev) => [...prev, userMsg, aiMsg]);
  };

  const updatePreferences = (updates) => {
    setPreferences((prev) => ({ ...prev, ...updates }));
  };

  const deleteCvFile = (cvId) => {
    setCvs((prev) => {
      const remaining = prev.filter((c) => c.id !== cvId);
      if (remaining.length > 0 && !remaining.some((c) => c.status === "Active")) {
        remaining[0] = { ...remaining[0], status: "Active" };
      }
      return remaining;
    });
  };

  const resetDemoData = () => {
    setProfile(baseProfile);
    setCvs(INITIAL_CVS);
    setJobs(INITIAL_JOBS);
    setApplications(INITIAL_APPLICATIONS);
    setBulletSuggestions(INITIAL_BULLET_SUGGESTIONS);
    setRoadmap(INITIAL_ROADMAP);
    setReminders(INITIAL_REMINDERS);
    setChatMessages(INITIAL_CHAT_MESSAGES);
    setPreferences(INITIAL_PREFERENCES);
    setDeletionRequested(false);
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
