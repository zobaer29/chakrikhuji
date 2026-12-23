"use client";

import { useState } from "react";
import { STAGE_DURATION_REPORT, WEEKLY_THROUGHPUT } from "../data/companyData";
import { useCompanyWorkspace } from "../context/CompanyWorkspaceProvider";
import { CompanyHeader, KpiCard, StatusBadge, ToastNotice } from "../ui/CompanyUI";

export default function CompanyReportsView() {
  const { jobs, candidates } = useCompanyWorkspace();
  const [range, setRange] = useState("30d");
  const [notice, setNotice] = useState("");

  const scale = range === "90d" ? 2.4 : range === "all" ? 3.8 : 1;
  const maxWeekly = Math.max(
    1,
    ...WEEKLY_THROUGHPUT.map((w) => Math.round(w.received * scale)),
  );
  const maxDays = 4.5;

  const totalReviewed = candidates.filter((c) => c.stage !== "New").length;
  const shortlistedTotal = candidates.filter((c) => c.stage === "Shortlisted").length;
  const boundaryReviewed = candidates.filter((c) => c.boundaryFlag).length;
  const conversionPct =
    totalReviewed > 0 ? Math.round((shortlistedTotal / totalReviewed) * 100) : 0;

  const handleExportCsv = () => {
    const rows = [
      ["Role", "CriteriaVersion", "TotalCandidates", "Reviewed", "Shortlisted", "BoundaryHeld"],
      ...jobs.map((job) => {
        const list = candidates.filter((c) => c.jobId === job.id);
        return [
          `"${job.title}"`,
          job.criteriaVersion,
          list.length,
          list.filter((c) => c.stage !== "New").length,
          list.filter((c) => c.stage === "Shortlisted").length,
          list.filter((c) => c.boundaryFlag).length,
        ];
      }),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `chakrikhuji-workflow-report-${range}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice(`Downloaded aggregate CSV report (${range}).`);
    setTimeout(() => setNotice(""), 3500);
  };

  return (
    <div>
      <CompanyHeader
        title="Workflow Reports"
        description="Aggregate hiring workflow performance, stage duration, and review throughput—strictly excluding sensitive or demographic traits."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-line bg-surface p-1" role="group" aria-label="Report period">
              {[
                ["30d", "30 days"],
                ["90d", "90 days"],
                ["all", "All time"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRange(id)}
                  aria-pressed={range === id}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    range === id ? "bg-brand text-paper" : "text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
            >
              Export CSV
            </button>
          </div>
        }
      />

      <ToastNotice message={notice} />

      {/* Privacy Notice */}
      <div className="mb-6 rounded-2xl border border-brand/25 bg-brand/5 p-4 text-xs leading-5 text-ink">
        <strong className="text-brand">Privacy-preserving aggregation:</strong> These metrics measure only operational throughput, time in stage, and human boundary reviews. No personal demographic attributes, photos, or protected-class inferences are collected or reported.
      </div>

      {/* KPI Row */}
      <section aria-label="Workflow summary KPIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Candidates reviewed"
          value={totalReviewed}
          hint={`Out of ${candidates.length} active records`}
          tone="brand"
        />
        <KpiCard
          label="Median time in review"
          value={STAGE_DURATION_REPORT.length > 0 ? `${STAGE_DURATION_REPORT[0].avgDays} days` : "—"}
          hint="Target SLA: 3.0 days"
          tone="ink"
        />
        <KpiCard
          label="Boundary human checks"
          value={boundaryReviewed}
          hint="Candidates held for human review"
          tone="orange"
        />
        <KpiCard
          label="Shortlist rate"
          value={`${conversionPct}%`}
          hint={`${shortlistedTotal} shortlisted from reviewed`}
          tone="brand"
        />
      </section>

      {/* Visual Charts Row */}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {/* Time in Stage */}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">Time in stage vs target SLA</h2>
          <p className="mt-0.5 text-xs text-muted">
            Aggregate average days spent per hiring stage.
          </p>
          <div className="mt-6 space-y-5">
            {STAGE_DURATION_REPORT.length === 0 ? (
              <p className="rounded-xl border border-dashed border-soft-line bg-paper/50 p-6 text-center text-xs text-muted">
                No stage duration metrics recorded yet.
              </p>
            ) : (
              STAGE_DURATION_REPORT.map((row) => {
              const widthPct = Math.min(100, Math.round((row.avgDays / maxDays) * 100));
              const targetPct = Math.min(100, Math.round((row.targetDays / maxDays) * 100));
              const isBoundary = row.stage.includes("Boundary");
              return (
                <div key={row.stage}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink">{row.stage}</span>
                    <span className="font-mono text-muted">
                      <strong className={isBoundary ? "text-orange" : "text-brand"}>
                        {row.avgDays}d
                      </strong>{" "}
                      / target {row.targetDays}d · {row.count} items
                    </span>
                  </div>
                  <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-paper">
                    <div
                      className={`h-full rounded-full transition-all ${isBoundary ? "bg-orange" : "bg-brand"}`}
                      style={{ width: `${widthPct}%` }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 w-0.5 bg-ink/50"
                      style={{ left: `${targetPct}%` }}
                    />
                  </div>
                </div>
              );
              })
            )}
          </div>
          <p className="mt-5 text-[11px] text-muted">
            Vertical marker indicates target SLA ceiling for each stage.
          </p>
        </section>

        {/* Weekly Throughput */}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-ink">Weekly review throughput</h2>
              <p className="mt-0.5 text-xs text-muted">
                Received vs reviewed vs shortlisted volumes ({range}).
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-soft-line" /> Received
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-brand" /> Reviewed
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-orange" /> Shortlisted
              </span>
            </div>
          </div>

          {WEEKLY_THROUGHPUT.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-soft-line bg-paper/50 p-6 text-center text-xs text-muted">
              No weekly throughput data recorded yet.
            </p>
          ) : (
            <div className="mt-6 grid grid-cols-4 gap-3 sm:gap-5">
            {WEEKLY_THROUGHPUT.map((wk) => {
              const rec = Math.round(wk.received * scale);
              const rev = Math.round(wk.reviewed * scale);
              const sh = Math.round(wk.shortlisted * scale);
              return (
                <div key={wk.week} className="flex flex-col items-center">
                  <div className="flex h-44 w-full items-end justify-center gap-1.5 border-b border-line pb-2">
                    <div
                      title={`Received: ${rec}`}
                      className="w-3 rounded-t-md bg-soft-line transition-all sm:w-4"
                      style={{ height: `${Math.max(8, Math.round((rec / maxWeekly) * 100))}%` }}
                    />
                    <div
                      title={`Reviewed: ${rev}`}
                      className="w-3 rounded-t-md bg-brand transition-all sm:w-4"
                      style={{ height: `${Math.max(8, Math.round((rev / maxWeekly) * 100))}%` }}
                    />
                    <div
                      title={`Shortlisted: ${sh}`}
                      className="w-3 rounded-t-md bg-orange transition-all sm:w-4"
                      style={{ height: `${Math.max(8, Math.round((sh / maxWeekly) * 100))}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-ink">{wk.week}</p>
                  <p className="font-mono text-[10px] text-muted">{rec}/{rev}/{sh}</p>
                </div>
              );
            })}
            </div>
          )}
        </section>
      </div>

      {/* Per-role live breakdown table */}
      <section className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-ink">Role-by-role aggregate snapshot</h2>
        <p className="mt-0.5 mb-4 text-xs text-muted">
          Live breakdown derived from your current workspace jobs and candidates.
        </p>
        <div tabIndex={0} role="region" aria-label="Role aggregate report" className="ck-table-wrap">
          <table className="ck-table ck-table-stack text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface text-[11px] font-semibold uppercase tracking-wider text-muted">
                <th className="py-3 pr-4">Role</th>
                <th className="px-3 py-3">Criteria</th>
                <th className="px-3 py-3 text-right">Total CVs</th>
                <th className="px-3 py-3 text-right">Reviewed</th>
                <th className="px-3 py-3 text-right">Boundary held</th>
                <th className="py-3 pl-3 text-right">Shortlisted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {jobs.map((job) => {
                const list = candidates.filter((c) => c.jobId === job.id);
                const rev = list.filter((c) => c.stage !== "New").length;
                const bnd = list.filter((c) => c.boundaryFlag).length;
                const sh = list.filter((c) => c.stage === "Shortlisted").length;
                return (
                  <tr key={job.id} className="hover:bg-paper/60">
                    <th scope="row" className="py-3.5 pr-4 font-semibold text-ink">
                      {job.title}
                    </th>
                    <td data-label="Criteria" className="px-3 py-3.5 font-mono text-xs text-muted">
                      {job.criteriaVersion}
                    </td>
                    <td data-label="Total CVs" className="px-3 py-3.5 text-right font-mono text-xs text-ink">
                      {list.length}
                    </td>
                    <td data-label="Reviewed" className="px-3 py-3.5 text-right font-mono text-xs text-ink">
                      {rev}
                    </td>
                    <td data-label="Boundary held" className="px-3 py-3.5 text-right">
                      {bnd > 0 ? <StatusBadge tone="orange">{bnd}</StatusBadge> : <span className="font-mono text-xs text-muted">0</span>}
                    </td>
                    <td data-label="Shortlisted" className="py-3.5 pl-3 text-right font-mono text-xs font-semibold text-brand">
                      {sh} / {job.shortlistLimit}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
