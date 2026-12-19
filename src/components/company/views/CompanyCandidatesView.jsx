"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useCompanyWorkspace } from "../context/CompanyWorkspaceProvider";
import { CompanyHeader, KpiCard, ModalDialog, StatusBadge, ToastNotice } from "../ui/CompanyUI";

export default function CompanyCandidatesView() {
  const { jobs, candidates, batches, addBatchUpload } = useCompanyWorkspace();
  const [activeTab, setActiveTab] = useState("directory");
  const [search, setSearch] = useState("");
  const [jobFilter, setJobFilter] = useState("All");
  const [stageFilter, setStageFilter] = useState("All");
  const [parseFilter, setParseFilter] = useState("All");
  const [selectedCandidate, setSelectedCandidate] = useState(null);

  // Batch upload state
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [batchName, setBatchName] = useState("");
  const [targetJobId, setTargetJobId] = useState(jobs[0]?.id ?? "");
  const [queuedFiles, setQueuedFiles] = useState([]);
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4000);
  };

  const parsedTotal = candidates.filter((c) => c.parsingStatus === "Parsed").length;
  const processingTotal = candidates.filter((c) => c.parsingStatus === "Processing").length;
  const warningTotal = candidates.filter((c) => c.parsingStatus === "Needs Attention").length;

  const filteredCandidates = candidates.filter((c) => {
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.cvFile.toLowerCase().includes(q) ||
      c.matchedSkills.some((s) => s.toLowerCase().includes(q));
    const matchJob = jobFilter === "All" || c.jobId === jobFilter;
    const matchStage = stageFilter === "All" || c.stage === stageFilter;
    const matchParse = parseFilter === "All" || c.parsingStatus === parseFilter;
    return matchQ && matchJob && matchStage && matchParse;
  });

  const acceptFiles = (fileList) => {
    const names = Array.from(fileList)
      .filter((f) => /\.(pdf|docx?)$/i.test(f.name))
      .map((f) => f.name);
    if (names.length === 0) {
      flash("Only PDF, DOC, or DOCX files are supported in the batch importer.");
      return;
    }
    setQueuedFiles((prev) => Array.from(new Set([...prev, ...names])));
  };

  const handleLoadSamples = () => {
    setQueuedFiles((prev) =>
      Array.from(
        new Set([
          ...prev,
          "Zarin_Tasnim_Frontend.pdf",
          "Ashikur_Rahman_NextJS.docx",
          "Hasib_Ahmed_Scan_CV.pdf",
        ]),
      ),
    );
  };

  const handleSubmitBatch = (e) => {
    e.preventDefault();
    if (queuedFiles.length === 0) return;
    addBatchUpload({
      name: batchName.trim() || `Demo Batch (${queuedFiles.length} CVs)`,
      jobId: targetJobId || jobs[0]?.id,
      files: queuedFiles,
    });
    const count = queuedFiles.length;
    setQueuedFiles([]);
    setBatchName("");
    setActiveTab("progress");
    flash(`Processed ${count} CV file(s) locally in preview mode — check parsing logs below.`);
  };

  return (
    <div>
      <CompanyHeader
        title="Candidates & Batch Upload"
        description="Browse submitted CVs, run client-side bulk PDF/DOCX import previews, and inspect parsing progress or warning logs."
        actions={
          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            className="cursor-pointer rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-paper transition-opacity hover:opacity-90"
          >
            + Bulk upload CVs
          </button>
        }
      />

      <ToastNotice message={notice} />

      {/* Summary KPIs */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total candidates" value={candidates.length} hint="Across all roles" tone="ink" />
        <KpiCard label="Parsed cleanly" value={parsedTotal} hint="Structured citations ready" tone="brand" />
        <KpiCard label="Processing" value={processingTotal} hint="Currently extracting" tone="ink" />
        <KpiCard label="Needs attention" value={warningTotal} hint="Layout/date warnings" tone="orange" />
      </div>

      {/* Main tabs */}
      <div
        role="tablist"
        aria-label="Candidate workspace views"
        className="mb-6 flex flex-wrap gap-2 border-b border-line pb-3"
      >
        {[
          ["directory", `Candidate directory (${candidates.length})`],
          ["upload", "Bulk upload"],
          ["progress", `Parsing progress & logs (${batches.length})`],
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

      {/* Tab 1: Candidate Directory */}
      {activeTab === "directory" && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="mb-5 grid gap-3 md:grid-cols-4">
            <div className="md:col-span-2">
              <label htmlFor="cand-search" className="sr-only">
                Search candidates
              </label>
              <input
                id="cand-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, filename, or skill…"
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-xs text-ink placeholder:text-muted focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cand-job-filter" className="sr-only">
                Filter by job
              </label>
              <select
                id="cand-job-filter"
                value={jobFilter}
                onChange={(e) => setJobFilter(e.target.value)}
                className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-xs font-medium text-ink focus:border-brand focus:outline-none"
              >
                <option value="All">All roles</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Filter by stage"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="rounded-xl border border-line bg-paper px-2.5 py-2.5 text-xs font-medium text-ink focus:border-brand focus:outline-none"
              >
                <option value="All">All stages</option>
                <option value="New">New</option>
                <option value="In Review">In Review</option>
                <option value="Shortlisted">Shortlisted</option>
                <option value="Rejected">Rejected</option>
              </select>
              <select
                aria-label="Filter by parsing status"
                value={parseFilter}
                onChange={(e) => setParseFilter(e.target.value)}
                className="rounded-xl border border-line bg-paper px-2.5 py-2.5 text-xs font-medium text-ink focus:border-brand focus:outline-none"
              >
                <option value="All">All parsing</option>
                <option value="Parsed">Parsed</option>
                <option value="Processing">Processing</option>
                <option value="Needs Attention">Attention</option>
              </select>
            </div>
          </div>

          <div tabIndex={0} role="region" aria-label="Candidate directory table" className="ck-table-wrap">
            <table className="ck-table ck-table-stack text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <th className="py-3 pr-4">Candidate</th>
                  <th className="px-3 py-3">Role</th>
                  <th className="px-3 py-3">CV File</th>
                  <th className="px-3 py-3">Parsing</th>
                  <th className="px-3 py-3">Stage</th>
                  <th className="px-3 py-3 text-right">Match</th>
                  <th className="py-3 pl-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredCandidates.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-xs text-muted">
                      No candidates match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredCandidates.map((cand) => {
                    const jobTitle = jobs.find((j) => j.id === cand.jobId)?.title ?? "Role";
                    return (
                      <tr key={cand.id} className="transition-colors hover:bg-paper/60">
                        <th scope="row" className="py-3.5 pr-4 font-semibold text-ink">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span>{cand.name}</span>
                              {cand.boundaryFlag && (
                                <StatusBadge tone="orange">Boundary</StatusBadge>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs font-normal text-muted">
                              {cand.experienceYears} yrs · {cand.location} · {cand.source}
                            </p>
                          </div>
                        </th>
                        <td data-label="Role" className="px-3 py-3.5 text-xs text-ink">
                          {jobTitle}
                        </td>
                        <td data-label="CV File" className="px-3 py-3.5 font-mono text-[11px] text-muted">
                          {cand.cvFile}
                        </td>
                        <td data-label="Parsing" className="px-3 py-3.5">
                          <StatusBadge
                            tone={
                              cand.parsingStatus === "Needs Attention"
                                ? "orange"
                                : cand.parsingStatus === "Processing"
                                  ? "neutral"
                                  : "brand"
                            }
                          >
                            {cand.parsingStatus}
                          </StatusBadge>
                        </td>
                        <td data-label="Stage" className="px-3 py-3.5">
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
                        </td>
                        <td data-label="Match" className="px-3 py-3.5 text-right font-mono text-xs font-bold text-ink">
                          {cand.matchScore}%
                        </td>
                        <td data-label="Details" className="py-3.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedCandidate(cand)}
                            className="cursor-pointer text-xs font-semibold text-brand hover:underline"
                          >
                            Inspect CV
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 2: Bulk Upload */}
      {activeTab === "upload" && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <form onSubmit={handleSubmitBatch} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="batch-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Batch label
                </label>
                <input
                  id="batch-name"
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="e.g. Dec Week 4 · Engineering referrals"
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="batch-role" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Assign to role
                </label>
                <select
                  id="batch-role"
                  value={targetJobId}
                  onChange={(e) => setTargetJobId(e.target.value)}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} ({j.criteriaVersion})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Dropzone */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                acceptFiles(e.dataTransfer.files);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-colors ${
                isDragging
                  ? "border-brand bg-brand/10"
                  : "border-soft-line bg-paper/60 hover:border-brand"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,application/pdf"
                onChange={(e) => acceptFiles(e.target.files)}
                className="sr-only"
              />
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-2xl font-light text-brand">
                ↑
              </span>
              <p className="mt-3 text-sm font-semibold text-ink">
                Drag & drop PDF or DOCX CVs here, or click to select
              </p>
              <p className="mt-1 text-xs text-muted">
                Frontend preview only — files stay 100% inside your browser and are never uploaded to a server.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleLoadSamples}
                className="cursor-pointer rounded-xl border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
              >
                Load 3 sample filenames
              </button>
              <span className="text-xs text-muted">
                {queuedFiles.length} file(s) queued
              </span>
            </div>

            {queuedFiles.length > 0 && (
              <ul className="divide-y divide-line rounded-xl border border-line bg-paper/50">
                {queuedFiles.map((fileName) => (
                  <li key={fileName} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                    <span className="truncate font-mono text-ink">{fileName}</span>
                    <button
                      type="button"
                      onClick={() => setQueuedFiles((prev) => prev.filter((f) => f !== fileName))}
                      className="cursor-pointer font-semibold text-orange hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={queuedFiles.length === 0}
                className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-xs font-semibold text-paper transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Process batch preview ({queuedFiles.length})
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tab 3: Parsing Progress & Error Logs */}
      {activeTab === "progress" && (
        <div className="space-y-4">
          {batches.map((batch) => {
            const jobTitle = jobs.find((j) => j.id === batch.jobId)?.title ?? "Role";
            const parsedPct = Math.round((batch.parsed / Math.max(1, batch.totalFiles)) * 100);
            const procPct = Math.round((batch.processing / Math.max(1, batch.totalFiles)) * 100);
            const errPct = Math.max(0, 100 - parsedPct - procPct);
            return (
              <article key={batch.id} className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={batch.errors > 0 ? "orange" : "brand"}>
                        {batch.status}
                      </StatusBadge>
                      <span className="font-mono text-[11px] text-muted">{batch.id}</span>
                    </div>
                    <h2 className="mt-2 text-base font-bold text-ink">{batch.name}</h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {jobTitle} · Uploaded by {batch.uploadedBy} · {batch.uploadedAt}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="font-semibold text-brand">{batch.parsed} parsed</span>
                    <span className="text-muted">{batch.processing} processing</span>
                    <span className={batch.errors > 0 ? "font-semibold text-orange" : "text-muted"}>
                      {batch.errors} warning(s)
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-paper" aria-hidden="true">
                  <div className="bg-brand" style={{ width: `${parsedPct}%` }} />
                  <div className="bg-soft-line" style={{ width: `${procPct}%` }} />
                  <div className="bg-orange" style={{ width: `${errPct}%` }} />
                </div>

                {batch.errorDetails.length > 0 && (
                  <div className="mt-4 rounded-xl border border-orange/35 bg-orange/5 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-orange">
                      Parsing warning log
                    </h3>
                    <ul className="mt-2 space-y-2 text-xs">
                      {batch.errorDetails.map((err) => (
                        <li key={`${err.file}-${err.code}`} className="flex flex-col gap-0.5">
                          <span className="font-mono font-semibold text-ink">
                            {err.file} · <span className="text-orange">{err.code}</span>
                          </span>
                          <span className="text-muted">{err.message}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Candidate CV Preview Modal */}
      <ModalDialog
        open={Boolean(selectedCandidate)}
        onClose={() => setSelectedCandidate(null)}
        titleId="cv-modal-title"
        title={selectedCandidate?.name ?? "Candidate CV"}
        subtitle={
          selectedCandidate
            ? `${selectedCandidate.email} · ${selectedCandidate.cvFile} (${selectedCandidate.fileFormat})`
            : ""
        }
      >
        {selectedCandidate && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-paper p-4">
              <div>
                <p className="text-xs text-muted">Role fit snapshot</p>
                <p className="mt-0.5 font-semibold text-ink">
                  {jobs.find((j) => j.id === selectedCandidate.jobId)?.title}
                </p>
                <p className="mt-1 text-xs text-muted">{selectedCandidate.parsingNote}</p>
              </div>
              <span className="font-mono text-3xl font-black text-brand">
                {selectedCandidate.matchScore}%
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Matched skills
                </h2>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedCandidate.matchedSkills.map((s) => (
                    <StatusBadge key={s} tone="brand">✓ {s}</StatusBadge>
                  ))}
                </div>
              </div>
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Skill gaps to verify
                </h2>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedCandidate.missingSkills.length === 0 ? (
                    <span className="text-xs text-muted">None flagged</span>
                  ) : (
                    selectedCandidate.missingSkills.map((s) => (
                      <StatusBadge key={s} tone="orange">+ {s}</StatusBadge>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Cited CV snippets
              </h2>
              {selectedCandidate.evidenceSnippets.length === 0 ? (
                <p className="mt-2 text-xs text-muted">
                  Parsing still in progress — snippets will appear once complete.
                </p>
              ) : (
                <div className="mt-2 space-y-2.5">
                  {selectedCandidate.evidenceSnippets.map((sn, i) => (
                    <blockquote
                      key={i}
                      className="rounded-xl border border-line bg-paper p-3.5 text-xs leading-5"
                    >
                      <p className="font-semibold text-ink">{sn.section}</p>
                      <p className="mt-1 italic text-muted">“{sn.quote}”</p>
                    </blockquote>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => setSelectedCandidate(null)}
                className="cursor-pointer rounded-xl border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink"
              >
                Close
              </button>
              <Link
                href="/company/shortlist"
                className="inline-flex items-center rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-paper hover:opacity-90"
              >
                Open in Shortlist Queue →
              </Link>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
