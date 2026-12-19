"use client";

import { useState } from "react";
import { INITIAL_PREFERENCES } from "../data/seekerData";
import { useSeekerWorkspace } from "../context/SeekerWorkspaceProvider";
import { SeekerHeader, StatusBadge, ToastNotice } from "../ui/SeekerUI";

export default function SeekerSettingsView() {
  const {
    profile,
    cvs,
    preferences,
    deletionRequested,
    updatePreferences,
    setDeletionRequested,
    resetDemoData,
  } = useSeekerWorkspace();

  const [activeTab, setActiveTab] = useState("account");
  const [prefDraft, setPrefDraft] = useState({ ...preferences });
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const handleSave = (e) => {
    e.preventDefault();
    updatePreferences(prefDraft);
    flash("Preferences saved in preview workspace.");
  };

  const handleExportData = () => {
    const payload = { profile, cvs, preferences };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "chakrikhuji-seeker-data.json";
    a.click();
    URL.revokeObjectURL(url);
    flash("Exported your preview data snapshot as JSON.");
  };

  return (
    <div>
      <SeekerHeader
        title="Privacy & Settings"
        description="Manage notification preferences, control consent for CV processing, export your records, or request deletion of your CV data."
        actions={
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              setPrefDraft({ ...INITIAL_PREFERENCES });
              flash("Reset all preview workspace data to defaults.");
            }}
            className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-muted hover:border-orange hover:text-orange"
          >
            Reset demo data
          </button>
        }
      />

      <ToastNotice message={notice} tone={deletionRequested && activeTab === "data" ? "orange" : "brand"} />

      <div
        role="tablist"
        aria-label="Privacy and settings tabs"
        className="mb-6 flex flex-wrap gap-2 border-b border-line pb-3"
      >
        {[
          ["account", "Account preferences"],
          ["consent", "Processing consent"],
          ["data", "Data deletion & export"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === id
                ? "bg-brand text-paper"
                : "border border-line bg-surface text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Account Preferences */}
      {activeTab === "account" && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <h2 className="text-lg font-semibold text-ink">Notifications & alerts</h2>
            <p className="text-xs text-muted">
              Signed in preview account: <strong className="text-ink">{profile.email}</strong>
            </p>
            <div className="space-y-3 pt-2">
              {[
                [
                  "emailJobAlerts",
                  "Matching job alerts",
                  "Receive email alerts when new roles strongly match your active CV.",
                ],
                [
                  "applicationStatusUpdates",
                  "Application status updates",
                  "Notify me when a hiring team updates an application stage or schedules an interview.",
                ],
                [
                  "weeklyRoadmapDigest",
                  "Weekly skill roadmap reminder",
                  "One short weekly summary of In Progress learning milestones.",
                ],
              ].map(([key, title, desc]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line bg-paper p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">{title}</p>
                    <p className="mt-0.5 text-xs text-muted">{desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefDraft[key]}
                    onChange={(e) => setPrefDraft((p) => ({ ...p, [key]: e.target.checked }))}
                    className="mt-1 h-4 w-4 shrink-0 accent-brand"
                  />
                </label>
              ))}
            </div>
            <div className="flex justify-end border-t border-line pt-4">
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
              >
                Save preferences
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tab 2: Processing Consent */}
      {activeTab === "consent" && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <h2 className="text-lg font-semibold text-ink">CV processing consent</h2>
            <p className="text-xs text-muted">
              You control how your uploaded CVs and profile data are used. Withdrawing consent stops processing immediately in the live product.
            </p>
            <div className="space-y-3 pt-2">
              {[
                [
                  "consentCvParsing",
                  "Structured CV parsing",
                  "Extract skills, experience dates, and project bullets for your CV Analyzer and applications.",
                ],
                [
                  "consentSkillGapAnalysis",
                  "Skill-gap & roadmap recommendations",
                  "Compare your profile with target job descriptions to suggest roadmap.sh topics.",
                ],
                [
                  "consentFairnessMatching",
                  "Fairness-aware shortlist protection",
                  "Include your application in human-reviewed boundary checks without using demographic traits.",
                ],
                [
                  "allowProfileDiscovery",
                  "Allow recruiter discovery (opt-in)",
                  "Keep off if you only want hiring teams to see your CV when you explicitly apply.",
                ],
                [
                  "shareAnonymousAggregates",
                  "Anonymous aggregate metrics",
                  "Contribute only anonymized counts to workflow speed reports (never personal details).",
                ],
              ].map(([key, title, desc]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line bg-paper p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">{title}</p>
                    <p className="mt-0.5 text-xs text-muted">{desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefDraft[key]}
                    onChange={(e) => setPrefDraft((p) => ({ ...p, [key]: e.target.checked }))}
                    className="mt-1 h-4 w-4 shrink-0 accent-brand"
                  />
                </label>
              ))}
            </div>
            <div className="flex justify-end border-t border-line pt-4">
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
              >
                Update consent controls
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tab 3: Data Deletion & Export */}
      {activeTab === "data" && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-ink">Export your data</h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              Download a portable JSON snapshot of your profile, {cvs.length} CV version record(s), and privacy preferences.
            </p>
            <button
              type="button"
              onClick={handleExportData}
              className="mt-4 cursor-pointer rounded-xl border border-line bg-paper px-4 py-2.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
            >
              Download data JSON
            </button>
          </section>

          <section className="rounded-2xl border border-orange/40 bg-orange/5 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink">Request CV & account deletion</h2>
              <StatusBadge tone={deletionRequested ? "orange" : "neutral"}>
                {deletionRequested ? "Request submitted (preview)" : "No active request"}
              </StatusBadge>
            </div>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-muted">
              In the live service, submitting a deletion request removes your stored CV files and personal profile details after identity verification. This preview only simulates the request state.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {!deletionRequested ? (
                <button
                  type="button"
                  onClick={() => {
                    setDeletionRequested(true);
                    flash("Simulated data deletion request recorded (preview only).");
                  }}
                  className="cursor-pointer rounded-xl bg-orange px-4 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
                >
                  Request deletion (preview)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDeletionRequested(false);
                    flash("Cancelled simulated deletion request.");
                  }}
                  className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                >
                  Cancel request
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
