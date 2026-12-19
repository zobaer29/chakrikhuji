"use client";

import Link from "next/link";
import { useState } from "react";
import { useSeekerWorkspace } from "../context/SeekerWorkspaceProvider";
import { KpiCard, ModalDialog, SeekerHeader, StatusBadge, ToastNotice } from "../ui/SeekerUI";

const STAGE_FILTERS = ["All", "Applied", "In Review", "Shortlisted", "Interview", "Closed"];

export default function SeekerApplicationsView() {
  const { applications, withdrawApplication } = useSeekerWorkspace();
  const [stageFilter, setStageFilter] = useState("All");
  const [selectedApp, setSelectedApp] = useState(null);
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const filtered = applications.filter(
    (a) => stageFilter === "All" || a.stage === stageFilter,
  );

  const stageTone = (stage) => {
    if (stage === "Shortlisted" || stage === "Interview") return "brand";
    if (stage === "In Review" || stage === "Applied") return "orange";
    return "neutral";
  };

  return (
    <div>
      <SeekerHeader
        title="My Applications"
        description="Follow every submitted application through each hiring stage and review recent recruiter updates."
        actions={
          <Link
            href="/seekers/jobs"
            className="inline-flex items-center rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
          >
            + Browse more roles
          </Link>
        }
      />

      <ToastNotice message={notice} />

      {/* Stage KPIs */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total tracked" value={applications.length} hint="All submitted roles" tone="ink" />
        <KpiCard
          label="In review / applied"
          value={applications.filter((a) => a.stage === "Applied" || a.stage === "In Review").length}
          hint="Awaiting recruiter update"
          tone="orange"
        />
        <KpiCard
          label="Shortlisted"
          value={applications.filter((a) => a.stage === "Shortlisted").length}
          hint="Advanced by human review"
          tone="brand"
        />
        <KpiCard
          label="Interviews"
          value={applications.filter((a) => a.stage === "Interview").length}
          hint="Active interview schedules"
          tone="brand"
        />
      </div>

      {/* Stage Filter Pills */}
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filter applications by stage">
        {STAGE_FILTERS.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStageFilter(st)}
            aria-pressed={stageFilter === st}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              stageFilter === st
                ? "border-brand bg-brand text-paper"
                : "border-line bg-surface text-muted hover:text-ink"
            }`}
          >
            {st} ({st === "All" ? applications.length : applications.filter((a) => a.stage === st).length})
          </button>
        ))}
      </div>

      {/* Tracker Table */}
      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div tabIndex={0} role="region" aria-label="Application tracker table" className="ck-table-wrap">
          <table className="ck-table ck-table-stack text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface text-[11px] font-semibold uppercase tracking-wider text-muted">
                <th className="py-3 pr-4">Role & Company</th>
                <th className="px-3 py-3">Current Stage</th>
                <th className="px-3 py-3">CV Version</th>
                <th className="px-3 py-3">Applied</th>
                <th className="px-3 py-3">Last Update</th>
                <th className="px-3 py-3 text-right">Match</th>
                <th className="py-3 pl-3 text-right">Timeline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-muted">
                    No applications in this stage right now.
                  </td>
                </tr>
              ) : (
                filtered.map((app) => (
                  <tr key={app.id} className="transition-colors hover:bg-paper/60">
                    <th scope="row" className="py-3.5 pr-4 font-semibold text-ink">
                      <div>
                        <p>{app.role}</p>
                        <p className="mt-0.5 text-xs font-normal text-muted">{app.company}</p>
                      </div>
                    </th>
                    <td data-label="Current Stage" className="px-3 py-3.5">
                      <StatusBadge tone={stageTone(app.stage)}>{app.stage}</StatusBadge>
                    </td>
                    <td data-label="CV Version" className="px-3 py-3.5 font-mono text-xs text-muted">
                      {app.cvVersion}
                    </td>
                    <td data-label="Applied" className="px-3 py-3.5 text-xs text-muted">
                      {app.appliedDate}
                    </td>
                    <td data-label="Last Update" className="px-3 py-3.5 text-xs text-muted">
                      {app.lastUpdate}
                    </td>
                    <td data-label="Match" className="px-3 py-3.5 text-right font-mono text-xs font-bold text-brand">
                      {app.matchScore}%
                    </td>
                    <td data-label="Timeline" className="py-3.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedApp(app)}
                        className="cursor-pointer text-xs font-semibold text-brand hover:underline"
                      >
                        View updates
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Application Timeline Modal */}
      <ModalDialog
        open={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        titleId="app-timeline-title"
        title={selectedApp?.role ?? "Application Updates"}
        subtitle={
          selectedApp
            ? `${selectedApp.company} · Submitted ${selectedApp.appliedDate} with CV ${selectedApp.cvVersion}`
            : ""
        }
        maxWidth="max-w-lg"
      >
        {selectedApp && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper p-4">
              <div>
                <p className="text-xs text-muted">Current hiring stage</p>
                <div className="mt-1">
                  <StatusBadge tone={stageTone(selectedApp.stage)}>{selectedApp.stage}</StatusBadge>
                </div>
              </div>
              <span className="font-mono text-3xl font-black text-brand">
                {selectedApp.matchScore}%
              </span>
            </div>

            <div className="rounded-xl border border-line bg-paper/60 p-4 text-xs leading-5 text-muted">
              <strong className="text-ink">Latest note:</strong> {selectedApp.note}
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Status updates
              </h2>
              <ol className="mt-3 space-y-3 border-l-2 border-brand/30 pl-4">
                {selectedApp.updates.map((upd, idx) => (
                  <li key={idx} className="relative text-xs">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-brand"
                    />
                    <p className="font-semibold text-ink">{upd.label}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted">{upd.date}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
              {selectedApp.stage !== "Closed" ? (
                <button
                  type="button"
                  onClick={() => {
                    withdrawApplication(selectedApp.id);
                    flash(`Withdrew preview application for ${selectedApp.role}.`);
                    setSelectedApp(null);
                  }}
                  className="cursor-pointer rounded-xl border border-orange/40 bg-orange/5 px-4 py-2 text-xs font-semibold text-orange hover:bg-orange hover:text-paper"
                >
                  Withdraw (preview)
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="cursor-pointer rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-paper"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
