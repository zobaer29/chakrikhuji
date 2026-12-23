"use client";

import { useState } from "react";
import { useSeekerWorkspace } from "../context/SeekerWorkspaceProvider";
import { KpiCard, SeekerHeader, StatusBadge, ToastNotice } from "../ui/SeekerUI";

const ATS_CHECKLIST = [
  { label: "Standard section headings (Experience, Skills, Education)", ok: true },
  { label: "Selectable text PDF/DOCX (no flattened image scan)", ok: true },
  { label: "Quantified impact metrics in bullet points", ok: true },
  { label: "Consistent date formatting across experience entries", ok: false },
];

export default function SeekerCvAnalyzerView() {
  const { cvs, jobs, profile, bulletSuggestions, updateBulletStatus } = useSeekerWorkspace();
  const activeCv = cvs.find((c) => c.status === "Active") ?? cvs[0];
  const [selectedJobId, setSelectedJobId] = useState(jobs[0]?.id ?? "");
  const [customJd, setCustomJd] = useState(jobs[0]?.jdText ?? "");
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const selectedJob = jobs.find((j) => j.id === selectedJobId);
  const jdLower = customJd.toLowerCase();

  // Compute live skill matches against the target JD text
  const candidateSkillPool = Array.from(
    new Set([
      ...(selectedJob?.requiredSkills ?? []),
      ...(selectedJob?.preferredSkills ?? []),
      ...profile.skills,
    ]),
  );
  const jdRelevantSkills = candidateSkillPool.filter((skill) =>
    jdLower.includes(skill.toLowerCase()),
  );
  const matchedSkills = jdRelevantSkills.filter((skill) =>
    profile.skills.some((ps) => ps.toLowerCase() === skill.toLowerCase()),
  );
  const missingSkills = jdRelevantSkills.filter(
    (skill) => !profile.skills.some((ps) => ps.toLowerCase() === skill.toLowerCase()),
  );
  const computedMatch =
    jdRelevantSkills.length > 0
      ? Math.round((matchedSkills.length / jdRelevantSkills.length) * 100)
      : selectedJob?.matchScore ?? 0;

  const pendingBullets = bulletSuggestions.filter((b) => b.status === "Pending").length;
  const approvedBullets = bulletSuggestions.filter((b) => b.status === "Approved").length;

  return (
    <div>
      <SeekerHeader
        title="CV Analyzer"
        description="Compare your active CV side by side with a target job description, inspect skill gaps and ATS readiness, and approve AI bullet rewrites before anything changes."
      />

      <ToastNotice message={notice} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Live JD match" value={`${computedMatch}%`} hint={`${matchedSkills.length} of ${jdRelevantSkills.length || 0} JD skills`} tone="brand" />
        <KpiCard label="ATS readiness" value={`${activeCv?.atsScore ?? 0}%`} hint={`Checked on ${activeCv?.version ?? "CV"}`} tone="ink" />
        <KpiCard label="Skill gaps" value={missingSkills.length} hint="Missing or underrepresented" tone="orange" />
        <KpiCard label="Bullet suggestions" value={pendingBullets} hint={`${approvedBullets} approved by you`} tone={pendingBullets > 0 ? "orange" : "brand"} />
      </div>

      {/* Side-by-side CV vs JD */}
      <div className="grid gap-6 xl:grid-cols-2">
        {/* Left: Target Job Description */}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">Target job description</h2>
            <select
              aria-label="Load saved job description"
              value={selectedJobId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedJobId(nextId);
                const found = jobs.find((j) => j.id === nextId);
                if (found) setCustomJd(found.jdText);
              }}
              className="rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} · {j.company}
                </option>
              ))}
            </select>
          </div>
          <label htmlFor="analyzer-jd" className="sr-only">
            Paste job description
          </label>
          <textarea
            id="analyzer-jd"
            rows={7}
            value={customJd}
            onChange={(e) => setCustomJd(e.target.value)}
            placeholder="Paste any job description here to recompute skill matches live…"
            className="w-full rounded-xl border border-line bg-paper p-4 text-sm leading-6 text-ink placeholder:text-muted focus:border-brand focus:outline-none"
          />
          <p className="mt-2 text-[11px] text-muted">
            Edits recalculate matched skills and gaps immediately inside your browser.
          </p>
        </section>

        {/* Right: Active CV Comparison & ATS Readiness */}
        <section className="space-y-5 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-bold text-ink">
                {activeCv ? `Active CV · ${activeCv.version}` : "No active CV yet"}
              </h2>
              <p className="font-mono text-[11px] text-muted">{activeCv?.fileName || "Upload a CV in your Profile"}</p>
            </div>
            <span className="font-mono text-2xl font-black text-brand">
              {computedMatch}%
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Matched skills
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {matchedSkills.length === 0 ? (
                  <span className="text-xs text-muted">Paste skills in JD to compare.</span>
                ) : (
                  matchedSkills.map((s) => (
                    <StatusBadge key={s} tone="brand">✓ {s}</StatusBadge>
                  ))
                )}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Skill gaps
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {missingSkills.length === 0 ? (
                  <span className="text-xs text-brand font-medium">No gaps detected!</span>
                ) : (
                  missingSkills.map((s) => (
                    <StatusBadge key={s} tone="orange">+ {s}</StatusBadge>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
              ATS readiness checklist
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs">
              {ATS_CHECKLIST.map((item) => (
                <li key={item.label} className="flex items-start gap-2">
                  <span className={item.ok ? "font-bold text-brand" : "font-bold text-orange"}>
                    {item.ok ? "✓" : "!"}
                  </span>
                  <span className="text-ink">{item.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Bullet Rewrite Suggestions */}
      <section className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-ink">AI bullet suggestions</h2>
          <p className="mt-0.5 text-xs text-muted">
            Review each suggested rewrite carefully. Approve only suggestions that accurately describe your real work.
          </p>
        </div>

        <div className="space-y-4">
          {bulletSuggestions.map((bul) => (
            <article key={bul.id} className="rounded-xl border border-line bg-paper/60 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <StatusBadge
                  tone={
                    bul.status === "Approved"
                      ? "brand"
                      : bul.status === "Dismissed"
                        ? "neutral"
                        : "orange"
                  }
                >
                  {bul.status}
                </StatusBadge>
                <span className="text-xs text-muted">{bul.reason}</span>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-line bg-surface p-3.5 text-xs leading-5">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted">
                    Original bullet
                  </p>
                  <p className="text-muted">{bul.original}</p>
                </div>
                <div className="rounded-lg border border-brand/35 bg-brand/5 p-3.5 text-xs leading-5">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-brand">
                    Suggested rewrite
                  </p>
                  <p className="font-medium text-ink">{bul.suggested}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {bul.status !== "Approved" && (
                  <button
                    type="button"
                    onClick={() => {
                      updateBulletStatus(bul.id, "Approved");
                      flash("Approved bullet rewrite suggestion (preview).");
                    }}
                    className="cursor-pointer rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-paper hover:opacity-90"
                  >
                    Approve rewrite
                  </button>
                )}
                {bul.status !== "Dismissed" && (
                  <button
                    type="button"
                    onClick={() => {
                      updateBulletStatus(bul.id, "Dismissed");
                      flash("Dismissed bullet suggestion.");
                    }}
                    className="cursor-pointer rounded-lg border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-orange hover:text-orange"
                  >
                    Dismiss
                  </button>
                )}
                {bul.status !== "Pending" && (
                  <button
                    type="button"
                    onClick={() => updateBulletStatus(bul.id, "Pending")}
                    className="cursor-pointer px-2 py-1.5 text-xs font-medium text-muted hover:text-brand"
                  >
                    Reset
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
