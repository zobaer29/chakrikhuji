"use client";

import Link from "next/link";
import { useState } from "react";
import { useSeekerWorkspace } from "../context/SeekerWorkspaceProvider";
import { SeekerHeader, StatusBadge, ToastNotice } from "../ui/SeekerUI";

export default function SeekerJobsView() {
  const { jobs, profile, toggleSaveJob, applyToJob } = useSeekerWorkspace();
  const [search, setSearch] = useState("");
  const [arrangement, setArrangement] = useState("All");
  const [savedOnly, setSavedOnly] = useState(false);
  const [selectedId, setSelectedId] = useState(jobs[0]?.id ?? "");
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const filtered = jobs.filter((job) => {
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      job.title.toLowerCase().includes(q) ||
      job.company.toLowerCase().includes(q) ||
      job.location.toLowerCase().includes(q) ||
      job.requiredSkills.some((s) => s.toLowerCase().includes(q));
    const matchArr = arrangement === "All" || job.arrangement === arrangement;
    const matchSaved = !savedOnly || job.saved;
    return matchQ && matchArr && matchSaved;
  });

  const selected = filtered.find((j) => j.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div>
      <SeekerHeader
        title="Find Jobs"
        description="Search opportunities, bookmark saved roles, and inspect explainable reasons why each role fits your CV."
        actions={
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            aria-pressed={savedOnly}
            className={`cursor-pointer rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors ${
              savedOnly
                ? "border-orange bg-orange text-paper"
                : "border-line bg-surface text-ink hover:border-brand hover:text-brand"
            }`}
          >
            {savedOnly ? "★ Showing saved" : `☆ Saved (${jobs.filter((j) => j.saved).length})`}
          </button>
        }
      />

      <ToastNotice message={notice} />

      {/* Search & Filters */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <label htmlFor="seeker-job-search" className="sr-only">
            Search jobs
          </label>
          <input
            id="seeker-job-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search role, company, location, or skill…"
            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by work arrangement">
          {["All", "Hybrid", "Remote", "On-site"].map((arr) => (
            <button
              key={arr}
              type="button"
              onClick={() => setArrangement(arr)}
              aria-pressed={arrangement === arr}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                arrangement === arr
                  ? "border-brand bg-brand text-paper"
                  : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              {arr}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail Grid */}
      <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
        <div className="space-y-3" aria-label="Matching jobs list">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-soft-line bg-surface p-8 text-center text-xs text-muted">
              No roles match your current filters.
            </div>
          ) : (
            filtered.map((job) => {
              const active = selected?.id === job.id;
              return (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => setSelectedId(job.id)}
                  className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? "border-brand bg-surface shadow-sm ring-1 ring-brand/25"
                      : "border-line bg-surface/75 hover:border-soft-line hover:bg-surface"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{job.title}</p>
                      <p className="mt-0.5 text-xs text-muted">{job.company}</p>
                    </div>
                    <span className="font-mono text-base font-black text-brand">
                      {job.matchScore}%
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] text-muted">
                    {job.location} · {job.arrangement} · {job.salaryRange}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {job.applied && <StatusBadge tone="brand">Applied</StatusBadge>}
                    {job.saved && <StatusBadge tone="orange">Saved</StatusBadge>}
                    <StatusBadge tone="neutral">{job.postedAt}</StatusBadge>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Job Detail & Explainable Match */}
        {selected && (
          <section className="min-w-0 space-y-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone="brand">{selected.arrangement}</StatusBadge>
                  <StatusBadge tone="neutral">{selected.employmentType}</StatusBadge>
                  <span className="text-xs text-muted">Posted {selected.postedAt}</span>
                </div>
                <h2 className="mt-2 text-2xl font-bold text-ink">{selected.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  {selected.company} · {selected.location} · {selected.salaryRange}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-4xl font-black leading-none text-brand">
                  {selected.matchScore}%
                </p>
                <p className="mt-1 text-[11px] font-medium text-muted">
                  CV match signal
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={selected.applied}
                onClick={() => {
                  applyToJob(selected.id);
                  flash(`Applied to ${selected.title} at ${selected.company} (tracked in My Applications).`);
                }}
                className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-xs font-semibold text-paper transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
              >
                {selected.applied ? "✓ Applied" : "Apply now (preview)"}
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleSaveJob(selected.id);
                  flash(
                    selected.saved
                      ? `Removed ${selected.title} from saved jobs.`
                      : `Saved ${selected.title} for later.`,
                  );
                }}
                className="cursor-pointer rounded-xl border border-line bg-paper px-4 py-2.5 text-xs font-semibold text-ink hover:border-orange hover:text-orange"
              >
                {selected.saved ? "★ Saved" : "☆ Save job"}
              </button>
              <Link
                href="/seekers/cv-analyzer"
                className="inline-flex items-center rounded-xl border border-line bg-paper px-4 py-2.5 text-xs font-semibold text-brand hover:border-brand"
              >
                Compare in CV Analyzer →
              </Link>
            </div>

            {/* Why this fits your CV */}
            <div className="rounded-xl border border-brand/25 bg-brand/5 p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-brand">
                Why this fits your CV
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs leading-5 text-ink">
                {selected.whyItFits.map((reason, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-bold text-brand" aria-hidden="true">✓</span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] text-muted">
                Match score is a transparent signal based on your listed skills—it does not guarantee an interview.
              </p>
            </div>

            {/* Skills Comparison */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Required skills
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.requiredSkills.map((skill) => {
                    const has = profile.skills.some(
                      (s) => s.toLowerCase() === skill.toLowerCase(),
                    );
                    return (
                      <StatusBadge key={skill} tone={has ? "brand" : "orange"}>
                        {has ? "✓" : "+"} {skill}
                      </StatusBadge>
                    );
                  })}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Gaps to explore
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.gaps.length === 0 ? (
                    <span className="text-xs text-muted">No major gaps detected.</span>
                  ) : (
                    selected.gaps.map((g) => (
                      <StatusBadge key={g} tone="orange">+ {g}</StatusBadge>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Job Description */}
            <div className="border-t border-line pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Role summary
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted">{selected.jdText}</p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
