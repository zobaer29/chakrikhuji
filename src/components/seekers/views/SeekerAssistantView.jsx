"use client";

import { useState } from "react";
import { INITIAL_INTERVIEW_PROMPTS } from "../data/seekerData";
import { useSeekerWorkspace } from "../context/SeekerWorkspaceProvider";
import { SeekerHeader, StatusBadge, ToastNotice } from "../ui/SeekerUI";

const QUICK_PROMPTS = [
  "Prepare interview questions for me",
  "Check my CV ATS readiness",
  "Which skill gaps should I prioritize?",
  "Add a follow-up reminder",
];

export default function SeekerAssistantView() {
  const {
    chatMessages,
    reminders,
    sendChatMessage,
    addReminder,
    toggleReminder,
    deleteReminder,
  } = useSeekerWorkspace();

  const [prompt, setPrompt] = useState("");
  const [sideTab, setSideTab] = useState("reminders");
  const [remTitle, setRemTitle] = useState("");
  const [remDate, setRemDate] = useState("2026-12-24");
  const [remTag, setRemTag] = useState("Follow-up");
  const [practiceNotes, setPracticeNotes] = useState({});
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    sendChatMessage(prompt);
    setPrompt("");
  };

  const handleAddReminder = (e) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    addReminder({
      title: remTitle.trim(),
      dueDate: remDate,
      tag: remTag,
    });
    setRemTitle("");
    flash("Added follow-up reminder.");
  };

  return (
    <div>
      <SeekerHeader
        title="AI Career Assistant"
        description="Get conversational career guidance, manage application follow-up reminders, and practice tailored interview questions."
        actions={
          <StatusBadge tone="brand" className="px-3 py-1 text-xs">
            {reminders.filter((r) => !r.done).length} open reminder(s)
          </StatusBadge>
        }
      />

      <ToastNotice message={notice} />

      <div className="grid gap-6 xl:grid-cols-[1.05fr_1fr]">
        {/* Career Guidance Chat */}
        <section
          aria-label="AI career guidance chat"
          className="flex min-h-[540px] flex-col rounded-2xl border border-line bg-surface"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-ink">Career guidance</h2>
              <p className="text-xs text-muted">
                Grounded in your active CV, saved jobs, and roadmap
              </p>
            </div>
            <StatusBadge tone="brand">Preview</StatusBadge>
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
                  {msg.role === "user" ? "You" : "Assistant"} · {msg.timestamp}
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
            <form onSubmit={handleChatSubmit} className="flex gap-2">
              <label htmlFor="seeker-chat-input" className="sr-only">
                Ask career assistant
              </label>
              <input
                id="seeker-chat-input"
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask about CV polish, interviews, or follow-ups…"
                className="flex-1 rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
              >
                Send
              </button>
            </form>
          </div>
        </section>

        {/* Reminders & Interview Prep */}
        <section className="flex flex-col rounded-2xl border border-line bg-surface p-5">
          <div role="tablist" aria-label="Assistant tools" className="mb-4 flex gap-2 border-b border-line pb-3">
            <button
              type="button"
              role="tab"
              aria-selected={sideTab === "reminders"}
              onClick={() => setSideTab("reminders")}
              className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                sideTab === "reminders" ? "bg-brand text-paper" : "bg-paper text-muted hover:text-ink"
              }`}
            >
              Reminders ({reminders.filter((r) => !r.done).length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sideTab === "interview"}
              onClick={() => setSideTab("interview")}
              className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                sideTab === "interview" ? "bg-brand text-paper" : "bg-paper text-muted hover:text-ink"
              }`}
            >
              Interview Prep ({INITIAL_INTERVIEW_PROMPTS.length})
            </button>
          </div>

          {sideTab === "reminders" && (
            <div className="space-y-4">
              <form onSubmit={handleAddReminder} className="space-y-2.5 rounded-xl border border-line bg-paper p-3.5">
                <input
                  type="text"
                  required
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder="Plan a follow-up or prep task…"
                  aria-label="New reminder title"
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  <input
                    type="date"
                    value={remDate}
                    onChange={(e) => setRemDate(e.target.value)}
                    aria-label="Reminder due date"
                    className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  />
                  <select
                    value={remTag}
                    onChange={(e) => setRemTag(e.target.value)}
                    aria-label="Reminder category"
                    className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  >
                    <option>Follow-up</option>
                    <option>Interview Prep</option>
                    <option>CV Polish</option>
                    <option>Learning</option>
                  </select>
                  <button
                    type="submit"
                    className="ml-auto cursor-pointer rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-paper hover:opacity-90"
                  >
                    + Add
                  </button>
                </div>
              </form>

              <ul className="space-y-2.5">
                {reminders.length === 0 ? (
                  <li className="py-6 text-center text-xs text-muted">No reminders scheduled.</li>
                ) : (
                  reminders.map((rem) => (
                    <li
                      key={rem.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-line bg-paper/60 p-3.5"
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={rem.done}
                          onChange={() => toggleReminder(rem.id)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                        />
                        <span className="min-w-0 text-xs">
                          <span className={`block font-semibold ${rem.done ? "text-muted line-through" : "text-ink"}`}>
                            {rem.title}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-muted">
                            Due {rem.dueDate} · {rem.tag}
                          </span>
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => deleteReminder(rem.id)}
                        aria-label={`Delete reminder ${rem.title}`}
                        className="cursor-pointer text-xs font-semibold text-muted hover:text-orange"
                      >
                        ×
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}

          {sideTab === "interview" && (
            <div className="space-y-3 overflow-y-auto">
              {INITIAL_INTERVIEW_PROMPTS.map((item) => (
                <article key={item.id} className="rounded-xl border border-line bg-paper/60 p-4">
                  <StatusBadge tone="brand">{item.topic}</StatusBadge>
                  <h3 className="mt-2 text-sm font-semibold text-ink">{item.question}</h3>
                  <p className="mt-1.5 text-xs leading-5 text-muted">
                    <strong className="text-ink">Tip:</strong> {item.tip}
                  </p>
                  <textarea
                    rows={2}
                    value={practiceNotes[item.id] ?? ""}
                    onChange={(e) =>
                      setPracticeNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Draft your example points (STAR format)…"
                    aria-label={`Practice answer notes for ${item.topic}`}
                    className="mt-3 w-full rounded-lg border border-line bg-surface p-2.5 text-xs text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                  />
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
