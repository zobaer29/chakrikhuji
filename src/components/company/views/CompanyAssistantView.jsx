"use client";

import { useState } from "react";
import { useCompanyWorkspace } from "../context/CompanyWorkspaceProvider";
import { CompanyHeader, StatusBadge, ToastNotice } from "../ui/CompanyUI";

const QUICK_PROMPTS = [
  "Summarize boundary group candidates",
  "Draft an interview invite email",
  "Share workflow stage speed report",
];

export default function CompanyAssistantView() {
  const { approvals, chatMessages, sendChatMessage, resolveApproval } = useCompanyWorkspace();
  const [prompt, setPrompt] = useState("");
  const [inboxFilter, setInboxFilter] = useState("Pending");
  const [decisionNotes, setDecisionNotes] = useState({});
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const pendingCount = approvals.filter((a) => a.status === "Pending").length;
  const visibleApprovals = approvals.filter(
    (a) => inboxFilter === "All" || a.status === inboxFilter,
  );

  const handleSend = (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    sendChatMessage(prompt);
    setPrompt("");
  };

  const handleDecision = (item, decision) => {
    const note = decisionNotes[item.id] ?? "";
    resolveApproval(item.id, decision, note);
    setDecisionNotes((prev) => ({ ...prev, [item.id]: "" }));
    flash(`${decision} "${item.title}" — logged to Audit Logs.`);
  };

  return (
    <div>
      <CompanyHeader
        title="AI Recruiter Assistant & Approvals"
        description="Collaborate with the recruiter copilot on candidate evidence while keeping all candidate emails, stage updates, and interview holds gated by human approval."
        actions={
          <StatusBadge tone={pendingCount > 0 ? "orange" : "brand"} className="px-3 py-1 text-xs">
            {pendingCount} pending approval{pendingCount === 1 ? "" : "s"}
          </StatusBadge>
        }
      />

      <ToastNotice message={notice} />

      <div className="grid gap-6 xl:grid-cols-[1.05fr_1fr]">
        {/* Recruiter Copilot Chat */}
        <section
          aria-label="Recruiter copilot chat"
          className="flex min-h-[540px] flex-col rounded-2xl border border-line bg-surface"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-ink">Recruiter copilot</h2>
              <p className="text-xs text-muted">
                Cites workspace evidence · Drafts only, never auto-sends
              </p>
            </div>
            <StatusBadge tone="brand">Guardrail On</StatusBadge>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {chatMessages.map((msg) => (
              <article
                key={msg.id}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                    msg.role === "user"
                      ? "bg-brand text-paper"
                      : "border border-line bg-paper text-ink"
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.citations?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {msg.citations.map((cite) => (
                        <span
                          key={cite}
                          className="rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-[10px] font-medium text-muted"
                        >
                          {cite}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <span className="mt-1 px-1 font-mono text-[10px] text-muted">
                  {msg.role === "user" ? "You" : "Copilot"} · {msg.timestamp}
                </span>
              </article>
            ))}
          </div>

          <div className="border-t border-line p-4">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendChatMessage(q)}
                  className="cursor-pointer rounded-full border border-line bg-paper px-3 py-1 text-[11px] font-medium text-muted transition-colors hover:border-brand hover:text-brand"
                >
                  {q}
                </button>
              ))}
            </div>
            <form onSubmit={handleSend} className="flex gap-2">
              <label htmlFor="copilot-input" className="sr-only">
                Message recruiter copilot
              </label>
              <input
                id="copilot-input"
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask about candidates, boundary flags, or draft an email…"
                className="flex-1 rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-paper transition-opacity hover:opacity-90"
              >
                Send
              </button>
            </form>
          </div>
        </section>

        {/* Approval Inbox */}
        <section
          aria-label="Approval inbox"
          className="flex flex-col rounded-2xl border border-line bg-surface p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-base font-bold text-ink">Approval Inbox</h2>
              <p className="text-xs text-muted">
                Review exact draft previews before authorizing any action.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter approvals">
            {["Pending", "Approved", "Rejected", "All"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setInboxFilter(tab)}
                aria-pressed={inboxFilter === tab}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  inboxFilter === tab
                    ? "border-brand bg-brand text-paper"
                    : "border-line bg-paper text-muted hover:text-ink"
                }`}
              >
                {tab} ({tab === "All" ? approvals.length : approvals.filter((a) => a.status === tab).length})
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-3 overflow-y-auto">
            {visibleApprovals.length === 0 ? (
              <div className="rounded-xl border border-dashed border-soft-line bg-paper/50 p-8 text-center text-xs text-muted">
                No {inboxFilter.toLowerCase()} approval requests.
              </div>
            ) : (
              visibleApprovals.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-line bg-paper/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge tone={item.status === "Pending" ? "orange" : item.status === "Approved" ? "brand" : "neutral"}>
                        {item.type}
                      </StatusBadge>
                      <StatusBadge tone={item.priority === "High" ? "orange" : "neutral"}>
                        {item.priority}
                      </StatusBadge>
                    </div>
                    <span className="font-mono text-[11px] text-muted">{item.id}</span>
                  </div>

                  <h3 className="mt-2.5 text-sm font-bold text-ink">{item.title}</h3>
                  <p className="mt-0.5 text-xs text-muted">
                    {item.role} · Requested by {item.requestedBy} · {item.requestedAt}
                  </p>
                  <p className="mt-2 text-xs font-medium text-ink">
                    Impact: <span className="font-normal text-muted">{item.impact}</span>
                  </p>

                  <pre className="mt-2.5 whitespace-pre-wrap rounded-lg border border-line bg-surface p-3 font-sans text-xs leading-5 text-ink">
                    {item.preview}
                  </pre>

                  {item.status === "Pending" ? (
                    <div className="mt-3 space-y-2.5">
                      <input
                        type="text"
                        value={decisionNotes[item.id] ?? ""}
                        onChange={(e) =>
                          setDecisionNotes((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional reviewer note logged to Audit Logs…"
                        aria-label={`Reviewer note for ${item.title}`}
                        className="w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleDecision(item, "Approved")}
                          className="cursor-pointer rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-paper hover:opacity-90"
                        >
                          Approve & execute preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(item, "Rejected")}
                          className="cursor-pointer rounded-lg border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-orange hover:text-orange"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs">
                      <StatusBadge tone={item.status === "Approved" ? "brand" : "orange"}>
                        {item.status}
                      </StatusBadge>
                      <span className="text-muted">
                        {item.resolutionNote || `Decision logged ${item.resolvedAt ?? ""}`}
                      </span>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
