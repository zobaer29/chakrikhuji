"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useCompanyWorkspace } from "../context/CompanyWorkspaceProvider";
import { CompanyHeader, StatusBadge, ToastNotice } from "../ui/CompanyUI";

const STAGES = ["New", "In Review", "Shortlisted", "Rejected"];
const SCORE_KEYS = [
  ["skills", "Skills"],
  ["experience", "Experience"],
  ["domainFit", "Domain Fit"],
  ["communication", "Communication"],
];

export default function CompanyShortlistView() {
  const searchParams = useSearchParams();
  const initialBoundary = searchParams.get("filter") === "boundary";
  const {
    jobs,
    candidates,
    retention,
    updateCandidateStage,
    updateCandidateDetails,
    addCandidateNote,
    queueApproval,
  } = useCompanyWorkspace();

  const [jobFilter, setJobFilter] = useState(initialBoundary ? "All" : (jobs[0]?.id ?? "All"));
  const [stageFilter, setStageFilter] = useState(initialBoundary ? "Boundary" : "All");
  const [selectedId, setSelectedId] = useState(candidates[0]?.id ?? "");
  const [noteInput, setNoteInput] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const activeJob = jobFilter === "All" ? null : jobs.find((j) => j.id === jobFilter);
  const roleCandidates =
    jobFilter === "All" ? candidates : candidates.filter((c) => c.jobId === jobFilter);

  const visibleCandidates = roleCandidates
    .filter((c) => {
      if (stageFilter === "Boundary") return c.boundaryFlag;
      return stageFilter === "All" || c.stage === stageFilter;
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  const selected =
    visibleCandidates.find((c) => c.id === selectedId) ??
    visibleCandidates[0] ??
    null;

  const shortlistedCount = roleCandidates.filter((c) => c.stage === "Shortlisted").length;
  const boundaryCount = roleCandidates.filter(
    (c) => c.boundaryFlag && c.stage !== "Shortlisted" && c.stage !== "Rejected",
  ).length;

  const handleStageChange = (cand, nextStage) => {
    if (cand.stage === nextStage) return;
    if (retention.requireOverrideReason && cand.boundaryFlag && !overrideReason.trim()) {
      flash("Policy enabled: add a short rationale below before moving a boundary-group candidate.");
      return;
    }
    updateCandidateStage(cand.id, nextStage, overrideReason);
    setOverrideReason("");
    flash(`Moved ${cand.name} to ${nextStage} and logged in Audit Logs.`);
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!selected || !noteInput.trim()) return;
    addCandidateNote(selected.id, noteInput);
    setNoteInput("");
    flash(`Added structured note for ${selected.name}.`);
  };

  const handleAddTag = (e) => {
    e.preventDefault();
    if (!selected || !tagInput.trim()) return;
    const tag = tagInput.trim();
    if (!selected.tags.includes(tag)) {
      updateCandidateDetails(selected.id, { tags: [...selected.tags, tag] });
    }
    setTagInput("");
  };

  const handleScoreUpdate = (key, val) => {
    if (!selected) return;
    updateCandidateDetails(selected.id, {
      scores: { ...selected.scores, [key]: val },
    });
  };

  const handleDraftEmail = () => {
    if (!selected) return;
    const jobTitle = jobs.find((j) => j.id === selected.jobId)?.title ?? "Open Role";
    queueApproval({
      type: "Email Draft",
      title: `Send interview invite to ${selected.name}`,
      role: jobTitle,
      candidateId: selected.id,
      candidateName: selected.name,
      priority: "High",
      impact: "Places email draft in Approval Inbox. Zero external mail sent automatically.",
      preview: `Subject: Interview Invitation — ${jobTitle}\n\nHi ${selected.name}, our hiring team reviewed your cited CV highlights and would love to invite you to the next conversation.`,
    });
    flash(`Queued interview invite draft for ${selected.name} in the Approval Inbox.`);
  };

  return (
    <div>
      <CompanyHeader
        title="Review & Shortlist Queue"
        description="Evaluate candidates with cited CV evidence, keep fairness-aware boundary candidates visible, and record structured human feedback."
        actions={
          <Link
            href="/company/assistant"
            className="inline-flex items-center rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
          >
            Open Approval Inbox →
          </Link>
        }
      />

      <ToastNotice message={notice} tone={notice.startsWith("Policy") ? "orange" : "brand"} />

      {/* Role Selector & Cutoff Snapshot */}
      <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="shortlist-role" className="text-xs font-semibold uppercase tracking-wider text-muted">
            Role
          </label>
          <select
            id="shortlist-role"
            value={jobFilter}
            onChange={(e) => {
              setJobFilter(e.target.value);
              setStageFilter("All");
            }}
            className="rounded-xl border border-line bg-paper px-3.5 py-2 text-sm font-semibold text-ink focus:border-brand focus:outline-none"
          >
            <option value="All">All roles ({candidates.length})</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title} ({j.criteriaVersion})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <StatusBadge tone="brand">
            Shortlisted: {shortlistedCount}
            {activeJob ? ` / ${activeJob.shortlistLimit}` : ""}
          </StatusBadge>
          <StatusBadge tone="orange">
            Boundary held: {boundaryCount} (±{retention.boundaryBufferMargin}%)
          </StatusBadge>
        </div>
      </div>

      {/* Stage Filter Pills */}
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter queue by pipeline stage">
        {[
          ["All", `All (${roleCandidates.length})`],
          ["New", `New (${roleCandidates.filter((c) => c.stage === "New").length})`],
          ["In Review", `In Review (${roleCandidates.filter((c) => c.stage === "In Review").length})`],
          ["Boundary", `Boundary Group (${roleCandidates.filter((c) => c.boundaryFlag).length})`],
          ["Shortlisted", `Shortlisted (${shortlistedCount})`],
          ["Rejected", `Rejected (${roleCandidates.filter((c) => c.stage === "Rejected").length})`],
        ].map(([key, label]) => {
          const isBoundary = key === "Boundary";
          const active = stageFilter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setStageFilter(key)}
              aria-pressed={active}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? isBoundary
                    ? "border-orange bg-orange text-paper"
                    : "border-brand bg-brand text-paper"
                  : isBoundary
                    ? "border-orange/40 bg-orange/5 text-orange hover:bg-orange/15"
                    : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Split-Pane Queue + Evidence Inspector */}
      <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
        {/* Candidate List */}
        <div className="space-y-3" aria-label="Candidates in queue">
          {visibleCandidates.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-soft-line bg-surface p-8 text-center text-xs text-muted">
              No candidates in this stage for the selected role.
            </div>
          ) : (
            visibleCandidates.map((cand) => {
              const isSelected = selected?.id === cand.id;
              return (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(cand.id);
                    setOverrideReason("");
                  }}
                  className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                    isSelected
                      ? cand.boundaryFlag
                        ? "border-orange bg-surface shadow-sm ring-1 ring-orange/30"
                        : "border-brand bg-surface shadow-sm ring-1 ring-brand/30"
                      : cand.boundaryFlag
                        ? "border-orange/35 bg-orange/5 hover:border-orange"
                        : "border-line bg-surface/75 hover:border-soft-line hover:bg-surface"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{cand.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {cand.experienceYears} yrs · {cand.location}
                      </p>
                    </div>
                    <span className={`font-mono text-base font-black ${cand.boundaryFlag ? "text-orange" : "text-brand"}`}>
                      {cand.matchScore}%
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <StatusBadge
                      tone={
                        cand.stage === "Shortlisted"
                          ? "brand"
                          : cand.stage === "Rejected"
                            ? "orange"
                            : "neutral"
                      }
                    >
                      {cand.stage}
                    </StatusBadge>
                    {cand.boundaryFlag && <StatusBadge tone="orange">Boundary Group</StatusBadge>}
                    {cand.parsingStatus === "Needs Attention" && (
                      <StatusBadge tone="orange">Verify CV</StatusBadge>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Evidence & Collaboration Inspector */}
        {selected && (
          <section className="min-w-0 space-y-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={selected.boundaryFlag ? "orange" : "brand"}>
                    {selected.stage}
                  </StatusBadge>
                  {selected.boundaryFlag && (
                    <StatusBadge tone="orange">Fairness Boundary Review</StatusBadge>
                  )}
                </div>
                <h2 className="mt-2 text-2xl font-bold text-ink">{selected.name}</h2>
                <p className="mt-1 text-xs text-muted">
                  {selected.email} · {jobs.find((j) => j.id === selected.jobId)?.title} ·{" "}
                  <span className="font-mono">{selected.cvFile}</span>
                </p>
              </div>
              <div className="text-right">
                <p className={`font-mono text-4xl font-black leading-none ${selected.boundaryFlag ? "text-orange" : "text-brand"}`}>
                  {selected.matchScore}%
                </p>
                <p className="mt-1 text-[11px] font-medium text-muted">
                  Criteria match signal
                </p>
              </div>
            </div>

            {selected.boundaryFlag && (
              <div className="rounded-xl border border-orange/35 bg-orange/5 p-4 text-xs leading-5 text-ink">
                <strong className="text-orange">Why this candidate is protected:</strong>{" "}
                Their score sits within ±{retention.boundaryBufferMargin}% of the shortlist cutoff. ChakriKhuji keeps them visible for human judgment rather than auto-rejecting.
              </div>
            )}

            {/* Stage Decision Controls */}
            <div className="rounded-xl border border-line bg-paper p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Human stage decision
                </h3>
                <button
                  type="button"
                  onClick={handleDraftEmail}
                  className="cursor-pointer text-xs font-semibold text-brand hover:underline"
                >
                  + Draft invite in Approval Inbox
                </button>
              </div>
              {retention.requireOverrideReason && (
                <div className="mt-3">
                  <label htmlFor="override-reason" className="sr-only">
                    Decision rationale
                  </label>
                  <input
                    id="override-reason"
                    type="text"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder={
                      selected.boundaryFlag
                        ? "Required for boundary candidates: note why advancing or declining…"
                        : "Optional rationale (recorded in Audit Logs)…"
                    }
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                  />
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {STAGES.map((stage) => (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => handleStageChange(selected, stage)}
                    aria-pressed={selected.stage === stage}
                    className={`cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      selected.stage === stage
                        ? stage === "Rejected"
                          ? "border-orange bg-orange text-paper"
                          : "border-brand bg-brand text-paper"
                        : "border-line bg-surface text-ink hover:border-brand hover:text-brand"
                    }`}
                  >
                    {stage}
                  </button>
                ))}
              </div>
            </div>

            {/* Cited Evidence */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Cited CV evidence snippets
              </h3>
              {selected.evidenceSnippets.length === 0 ? (
                <p className="mt-2 rounded-xl border border-dashed border-soft-line bg-paper/50 p-4 text-xs text-muted">
                  No citations extracted yet.
                </p>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  {selected.evidenceSnippets.map((sn, i) => (
                    <blockquote
                      key={i}
                      className="rounded-xl border-l-4 border-brand bg-paper p-4 text-xs leading-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-ink">{sn.section}</span>
                        <StatusBadge tone="brand">{sn.criterion}</StatusBadge>
                      </div>
                      <p className="mt-1.5 italic text-muted">“{sn.quote}”</p>
                    </blockquote>
                  ))}
                </div>
              )}
            </div>

            {/* Skills & Gaps */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Matched skills
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.matchedSkills.map((s) => (
                    <StatusBadge key={s} tone="brand">✓ {s}</StatusBadge>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Gaps to probe in interview
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.missingSkills.length === 0 ? (
                    <span className="text-xs text-muted">None flagged</span>
                  ) : (
                    selected.missingSkills.map((s) => (
                      <StatusBadge key={s} tone="orange">+ {s}</StatusBadge>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Structured Scorecard */}
            <div className="rounded-xl border border-line bg-paper p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Structured human scorecard (1–5)
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {SCORE_KEYS.map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between rounded-lg bg-surface px-3 py-2 border border-line">
                    <span className="text-xs font-medium text-ink">{label}</span>
                    <div className="flex gap-1" role="group" aria-label={`${label} rating`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => handleScoreUpdate(key, n)}
                          aria-pressed={selected.scores[key] === n}
                          className={`h-6 w-6 cursor-pointer rounded text-[11px] font-bold transition-colors ${
                            selected.scores[key] >= n
                              ? "bg-brand text-paper"
                              : "bg-paper text-muted hover:text-ink"
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tags & Notes */}
            <div className="grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Tags
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-medium text-ink"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() =>
                          updateCandidateDetails(selected.id, {
                            tags: selected.tags.filter((t) => t !== tag),
                          })
                        }
                        aria-label={`Remove tag ${tag}`}
                        className="cursor-pointer text-muted hover:text-orange"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <form onSubmit={handleAddTag} className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="Add tag…"
                    aria-label="Add candidate tag"
                    className="flex-1 rounded-lg border border-line bg-paper px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                  >
                    Add
                  </button>
                </form>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Reviewer notes
                </h3>
                <form onSubmit={handleAddNote} className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Share evidence-based note…"
                    aria-label="Add reviewer note"
                    className="flex-1 rounded-lg border border-line bg-paper px-3 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-paper hover:opacity-90"
                  >
                    Save
                  </button>
                </form>
                <ul className="mt-3 space-y-2">
                  {selected.notes.length === 0 ? (
                    <li className="text-xs text-muted">No reviewer notes recorded yet.</li>
                  ) : (
                    selected.notes.map((n) => (
                      <li key={n.id} className="rounded-lg border border-line bg-paper p-2.5 text-xs">
                        <p className="font-semibold text-ink">
                          {n.author} <span className="font-normal text-muted">· {n.date}</span>
                        </p>
                        <p className="mt-1 leading-5 text-muted">{n.text}</p>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
