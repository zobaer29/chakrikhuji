"use client";

import { useState } from "react";
import { useCompanyWorkspace } from "../context/CompanyWorkspaceProvider";
import { CompanyHeader, KpiCard, ModalDialog, StatusBadge, ToastNotice } from "../ui/CompanyUI";

export default function CompanyAuditLogsView() {
  const { auditLogs } = useCompanyWorkspace();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [actorType, setActorType] = useState("All");
  const [selectedLog, setSelectedLog] = useState(null);
  const [notice, setNotice] = useState("");

  const criteriaCount = auditLogs.filter((l) => l.category === "Criteria Version").length;
  const agentCount = auditLogs.filter((l) => l.category === "Model & Agent").length;
  const overrideCount = auditLogs.filter((l) => l.category === "Human Override").length;

  const filtered = auditLogs.filter((log) => {
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      log.action.toLowerCase().includes(q) ||
      log.target.toLowerCase().includes(q) ||
      log.actor.toLowerCase().includes(q) ||
      log.detail.toLowerCase().includes(q);
    const matchCat = category === "All" || log.category === category;
    const matchActor = actorType === "All" || log.actorType === actorType;
    return matchQ && matchCat && matchActor;
  });

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "chakrikhuji-audit-logs.json";
    a.click();
    URL.revokeObjectURL(url);
    setNotice(`Exported ${filtered.length} audit log record(s) as JSON.`);
    setTimeout(() => setNotice(""), 3500);
  };

  return (
    <div>
      <CompanyHeader
        title="Audit Logs"
        description="Trace every shortlist criteria version change, AI model or agent proposal, and human reviewer override with full recorded context."
        actions={
          <button
            type="button"
            onClick={handleExportJson}
            className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
          >
            Export JSON ({filtered.length})
          </button>
        }
      />

      <ToastNotice message={notice} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total events" value={auditLogs.length} hint="Immutable preview trail" tone="ink" />
        <KpiCard label="Criteria versions" value={criteriaCount} hint="Role weights & policies" tone="brand" />
        <KpiCard label="Model & agent" value={agentCount} hint="Parser & copilot history" tone="orange" />
        <KpiCard label="Human overrides" value={overrideCount} hint="Manual reviewer decisions" tone="brand" />
      </div>

      {/* Filters */}
      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <label htmlFor="audit-search" className="sr-only">
              Search audit logs
            </label>
            <input
              id="audit-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search actor, action, target, or rationale…"
              className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-xs text-ink placeholder:text-muted focus:border-brand focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by audit category">
              {["All", "Criteria Version", "Model & Agent", "Human Override"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={category === cat}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    category === cat
                      ? "border-brand bg-brand text-paper"
                      : "border-line bg-paper text-muted hover:text-ink"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <select
              aria-label="Filter by actor type"
              value={actorType}
              onChange={(e) => setActorType(e.target.value)}
              className="rounded-xl border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
            >
              <option value="All">All actors</option>
              <option value="Human">Human</option>
              <option value="AI">AI Agent</option>
              <option value="System">System</option>
            </select>
          </div>
        </div>

        <div tabIndex={0} role="region" aria-label="Audit logs table" className="ck-table-wrap">
          <table className="ck-table ck-table-stack text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface text-[11px] font-semibold uppercase tracking-wider text-muted">
                <th className="py-3 pr-4">Timestamp</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Actor</th>
                <th className="px-3 py-3">Action & Target</th>
                <th className="px-3 py-3">Severity</th>
                <th className="py-3 pl-3 text-right">Context</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-muted">
                    No audit records match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="transition-colors hover:bg-paper/60">
                    <th scope="row" className="whitespace-nowrap py-3.5 pr-4 font-mono text-[11px] font-medium text-muted">
                      {log.timestamp}
                    </th>
                    <td data-label="Category" className="px-3 py-3.5">
                      <StatusBadge
                        tone={
                          log.category === "Model & Agent"
                            ? "orange"
                            : log.category === "Criteria Version"
                              ? "ink"
                              : "brand"
                        }
                      >
                        {log.category}
                      </StatusBadge>
                    </td>
                    <td data-label="Actor" className="px-3 py-3.5 text-xs">
                      <p className="font-semibold text-ink">{log.actor}</p>
                      <p className="text-[11px] text-muted">{log.actorType}</p>
                    </td>
                    <td data-label="Action" className="px-3 py-3.5 text-xs">
                      <p className="font-semibold text-ink">{log.action}</p>
                      <p className="mt-0.5 text-muted">{log.target}</p>
                    </td>
                    <td data-label="Severity" className="px-3 py-3.5">
                      <StatusBadge
                        tone={
                          log.severity === "Warning" || log.severity === "Notice"
                            ? "orange"
                            : log.severity === "Override"
                              ? "brand"
                              : "neutral"
                        }
                      >
                        {log.severity}
                      </StatusBadge>
                    </td>
                    <td data-label="Context" className="py-3.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        className="cursor-pointer text-xs font-semibold text-brand hover:underline"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ModalDialog
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        titleId="audit-modal-title"
        title={selectedLog?.action ?? "Audit Record"}
        subtitle={selectedLog ? `${selectedLog.id} · ${selectedLog.timestamp}` : ""}
        maxWidth="max-w-lg"
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-paper p-4">
              <div>
                <p className="text-muted">Category</p>
                <p className="mt-0.5 font-semibold text-ink">{selectedLog.category}</p>
              </div>
              <div>
                <p className="text-muted">Actor</p>
                <p className="mt-0.5 font-semibold text-ink">
                  {selectedLog.actor} ({selectedLog.actorType})
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-muted">Target entity</p>
                <p className="mt-0.5 font-semibold text-ink">{selectedLog.target}</p>
              </div>
            </div>
            <div>
              <p className="mb-1.5 font-semibold uppercase tracking-wider text-muted">
                Recorded rationale & context
              </p>
              <p className="rounded-xl border border-line bg-paper p-4 leading-6 text-ink">
                {selectedLog.detail}
              </p>
            </div>
            <div className="flex justify-end border-t border-line pt-4">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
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
