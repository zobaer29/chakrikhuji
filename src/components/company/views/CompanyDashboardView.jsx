"use client";

import Link from "next/link";
import { useState } from "react";
import { useCompanyWorkspace } from "../context/CompanyWorkspaceProvider";
import { CompanyHeader, KpiCard, StatusBadge, ToastNotice } from "../ui/CompanyUI";

export default function CompanyDashboardView() {
  const {
    companyProfile,
    jobs,
    candidates,
    approvals,
    auditLogs,
    retention,
    resolveApproval,
  } = useCompanyWorkspace();
  const [notice, setNotice] = useState("");

  const activeJobs = jobs.filter((j) => j.status === "Active");
  const parsedCount = candidates.filter((c) => c.parsingStatus === "Parsed").length;
  const attentionCount = candidates.filter(
    (c) => c.parsingStatus === "Needs Attention" || c.parsingStatus === "Processing",
  ).length;
  const pendingReviewCandidates = candidates.filter(
    (c) => c.stage === "New" || c.stage === "In Review",
  );
  const boundaryCandidates = candidates.filter(
    (c) => c.boundaryFlag && c.stage !== "Shortlisted" && c.stage !== "Rejected",
  );
  const pendingApprovals = approvals.filter((a) => a.status === "Pending");
  const recentCandidates = candidates.slice(0, 5);
  const recentLogs = auditLogs.slice(0, 5);

  const handleQuickDecision = (id, decision, title) => {
    resolveApproval(id, decision, `Resolved from Dashboard quick queue.`);
    setNotice(`${decision}: ${title}`);
    setTimeout(() => setNotice(""), 3500);
  };

  return (
    <div>
      <CompanyHeader
        eyebrow={companyProfile.name ? `${companyProfile.name} · Workspace` : "Company workspace"}
        title="Dashboard"
        description="Track open roles, incoming CV parsing, fairness-aware human reviews, and AI actions awaiting approval."
        actions={
          <>
            <Link
              href="/company/candidates"
              className="inline-flex items-center justify-center rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
            >
              Batch upload CVs
            </Link>
            <Link
              href="/company/jobs"
              className="inline-flex items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-paper transition-opacity hover:opacity-90"
            >
              + Manage jobs
            </Link>
          </>
        }
      />

      <ToastNotice message={notice} />

      {/* Top KPI Grid */}
      <section aria-label="Hiring overview metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Open roles"
          value={activeJobs.length}
          hint={`${jobs.length} total roles (${jobs.length - activeJobs.length} draft/paused)`}
          tone="brand"
          footer={
            <Link href="/company/jobs" className="text-xs font-semibold text-brand hover:underline">
              View job descriptions →
            </Link>
          }
        />
        <KpiCard
          label="Incoming CVs"
          value={candidates.length}
          hint={`${parsedCount} parsed · ${attentionCount} processing or flagged`}
          tone="ink"
          footer={
            <Link href="/company/candidates" className="text-xs font-semibold text-brand hover:underline">
              Open candidate directory →
            </Link>
          }
        />
        <KpiCard
          label="Pending reviews"
          value={pendingReviewCandidates.length}
          hint={`${boundaryCandidates.length} in fairness boundary group (±${retention.boundaryBufferMargin}%)`}
          tone="orange"
          footer={
            <Link href="/company/shortlist" className="text-xs font-semibold text-orange hover:underline">
              Review shortlist queue →
            </Link>
          }
        />
        <KpiCard
          label="Awaiting approval"
          value={pendingApprovals.length}
          hint="AI emails, stage updates & interview holds"
          tone={pendingApprovals.length > 0 ? "orange" : "brand"}
          footer={
            <Link href="/company/assistant" className="text-xs font-semibold text-brand hover:underline">
              Open approval inbox →
            </Link>
          }
        />
      </section>

      {/* Fairness-aware boundary alert */}
      {boundaryCandidates.length > 0 && (
        <section
          aria-label="Fairness-aware boundary group notice"
          className="mt-6 flex flex-col gap-4 rounded-2xl border border-orange/35 bg-orange/5 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="orange">Fairness Guard · Human Review</StatusBadge>
              <span className="text-xs text-muted">
                ±{retention.boundaryBufferMargin}% cutoff buffer active
              </span>
            </div>
            <h2 className="mt-2 text-base font-semibold text-ink">
              {boundaryCandidates.length} closely matched{" "}
              {boundaryCandidates.length === 1 ? "candidate is" : "candidates are"} held for human review
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              {boundaryCandidates.map((c) => `${c.name} (${c.matchScore}%)`).join(" · ")} — protected from automatic rejection so reviewers can verify cited CV snippets.
            </p>
          </div>
          <Link
            href="/company/shortlist?filter=boundary"
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-orange/45 bg-surface px-4 py-2.5 text-xs font-semibold text-orange transition-colors hover:bg-orange hover:text-paper"
          >
            Inspect boundary group →
          </Link>
        </section>
      )}

      {/* Active Roles Pipeline Table */}
      <section className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">Open roles & shortlist pipeline</h2>
            <p className="mt-0.5 text-xs text-muted">
              Criteria versions and candidate counts across every role in your workspace.
            </p>
          </div>
          <Link href="/company/reports" className="text-xs font-semibold text-brand hover:underline">
            Workflow reports →
          </Link>
        </div>

        <div tabIndex={0} role="region" aria-label="Open roles pipeline" className="ck-table-wrap">
          <table className="ck-table ck-table-stack text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface text-[11px] font-semibold uppercase tracking-wider text-muted">
                <th className="py-3 pr-4">Role</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Criteria</th>
                <th className="px-3 py-3 text-right">Shortlist cap</th>
                <th className="px-3 py-3 text-right">In queue</th>
                <th className="px-3 py-3 text-right">Boundary</th>
                <th className="px-3 py-3 text-right">Shortlisted</th>
                <th className="py-3 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {jobs.map((job) => {
                const roleCandidates = candidates.filter((c) => c.jobId === job.id);
                const inQueue = roleCandidates.filter(
                  (c) => c.stage === "New" || c.stage === "In Review",
                ).length;
                const boundary = roleCandidates.filter(
                  (c) => c.boundaryFlag && c.stage !== "Shortlisted" && c.stage !== "Rejected",
                ).length;
                const shortlisted = roleCandidates.filter((c) => c.stage === "Shortlisted").length;
                return (
                  <tr key={job.id} className="transition-colors hover:bg-paper/60">
                    <th scope="row" className="py-3.5 pr-4 font-semibold text-ink">
                      <div>
                        <p>{job.title}</p>
                        <p className="mt-0.5 text-xs font-normal text-muted">
                          {job.department} · {job.location}
                        </p>
                      </div>
                    </th>
                    <td data-label="Status" className="px-3 py-3.5">
                      <StatusBadge tone={job.status === "Active" ? "brand" : "neutral"}>
                        {job.status}
                      </StatusBadge>
                    </td>
                    <td data-label="Criteria" className="px-3 py-3.5 font-mono text-xs text-muted">
                      {job.criteriaVersion}
                    </td>
                    <td data-label="Shortlist cap" className="px-3 py-3.5 text-right font-mono text-xs text-ink">
                      {job.shortlistLimit}
                    </td>
                    <td data-label="In queue" className="px-3 py-3.5 text-right font-mono text-xs text-ink">
                      {inQueue}
                    </td>
                    <td data-label="Boundary" className="px-3 py-3.5 text-right">
                      {boundary > 0 ? (
                        <StatusBadge tone="orange">+{boundary}</StatusBadge>
                      ) : (
                        <span className="font-mono text-xs text-muted">0</span>
                      )}
                    </td>
                    <td data-label="Shortlisted" className="px-3 py-3.5 text-right font-mono text-xs font-semibold text-brand">
                      {shortlisted} / {job.shortlistLimit}
                    </td>
                    <td data-label="Action" className="py-3.5 pl-3 text-right">
                      <Link
                        href="/company/shortlist"
                        className="text-xs font-semibold text-brand hover:underline"
                      >
                        Review →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Lower two-column grid */}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {/* Approval Inbox snapshot */}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">Awaiting human approval</h2>
              <p className="mt-0.5 text-xs text-muted">
                Nothing is sent or changed without your explicit sign-off.
              </p>
            </div>
            <Link href="/company/assistant" className="text-xs font-semibold text-brand hover:underline">
              See all →
            </Link>
          </div>
          {pendingApprovals.length === 0 ? (
            <div className="rounded-xl border border-dashed border-soft-line bg-paper/50 p-6 text-center">
              <p className="text-sm font-medium text-ink">All caught up</p>
              <p className="mt-1 text-xs text-muted">
                No AI drafts or stage updates are currently waiting for review.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingApprovals.slice(0, 3).map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-line bg-paper/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge tone={item.priority === "High" ? "orange" : "brand"}>
                      {item.type}
                    </StatusBadge>
                    <span className="font-mono text-[11px] text-muted">
                      {item.requestedAt}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-muted">{item.impact}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickDecision(item.id, "Approved", item.title)}
                      className="cursor-pointer rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-paper transition-opacity hover:opacity-90"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDecision(item.id, "Rejected", item.title)}
                      className="cursor-pointer rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-orange hover:text-orange"
                    >
                      Reject
                    </button>
                    <Link
                      href="/company/assistant"
                      className="inline-flex items-center px-2 py-1.5 text-xs font-medium text-muted hover:text-brand"
                    >
                      Preview draft →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Recent CVs + Audit Trail */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-ink">Recent CV submissions</h2>
              <Link href="/company/candidates" className="text-xs font-semibold text-brand hover:underline">
                Directory →
              </Link>
            </div>
            <ul className="divide-y divide-line">
              {recentCandidates.map((cand) => {
                const jobTitle = jobs.find((j) => j.id === cand.jobId)?.title ?? "Role";
                return (
                  <li key={cand.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{cand.name}</p>
                      <p className="truncate text-xs text-muted">
                        {jobTitle} · {cand.fileFormat} · {cand.uploadedAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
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
                      <span className="font-mono text-xs font-bold text-ink">
                        {cand.matchScore}%
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-ink">Recent audit trail</h2>
              <Link href="/company/audit-logs" className="text-xs font-semibold text-brand hover:underline">
                Full log →
              </Link>
            </div>
            <ul className="space-y-3">
              {recentLogs.map((log) => (
                <li key={log.id} className="flex gap-3 text-xs">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      log.actorType === "AI"
                        ? "bg-orange"
                        : log.actorType === "Human"
                          ? "bg-brand"
                          : "bg-muted"
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      {log.action}{" "}
                      <span className="font-normal text-muted">· {log.target}</span>
                    </p>
                    <p className="mt-0.5 text-muted">
                      {log.actor} · <span className="font-mono">{log.timestamp}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
