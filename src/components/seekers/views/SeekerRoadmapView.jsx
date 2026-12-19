"use client";

import { useState } from "react";
import { useSeekerWorkspace } from "../context/SeekerWorkspaceProvider";
import { KpiCard, ModalDialog, SeekerHeader, StatusBadge, ToastNotice } from "../ui/SeekerUI";

export default function SeekerRoadmapView() {
  const { roadmap, profile, updateRoadmapStatus, addRoadmapItem } = useSeekerWorkspace();
  const [statusFilter, setStatusFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    skill: "",
    category: "Core Frontend",
    priority: "Medium",
    hoursEstimate: 8,
    resourceTitle: "roadmap.sh Guide",
    resourceUrl: "https://roadmap.sh/roadmaps",
    note: "",
  });
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const completedCount = roadmap.filter((r) => r.status === "Completed").length;
  const inProgressCount = roadmap.filter((r) => r.status === "In Progress").length;
  const remainingHours = roadmap
    .filter((r) => r.status !== "Completed")
    .reduce((sum, r) => sum + Number(r.hoursEstimate || 0), 0);
  const progressPct =
    roadmap.length > 0 ? Math.round((completedCount / roadmap.length) * 100) : 0;

  const visible = roadmap.filter(
    (r) => statusFilter === "All" || r.status === statusFilter,
  );

  const handleAddGoal = (e) => {
    e.preventDefault();
    if (!form.skill.trim()) return;
    addRoadmapItem({
      skill: form.skill.trim(),
      category: form.category,
      priority: form.priority,
      targetRole: profile.targetRole,
      hoursEstimate: Number(form.hoursEstimate) || 6,
      resourceTitle: form.resourceTitle.trim() || "roadmap.sh",
      resourceUrl: form.resourceUrl.trim() || "https://roadmap.sh/roadmaps",
      note: form.note.trim() || "Personal learning milestone.",
    });
    setForm({
      skill: "",
      category: "Core Frontend",
      priority: "Medium",
      hoursEstimate: 8,
      resourceTitle: "roadmap.sh Guide",
      resourceUrl: "https://roadmap.sh/roadmaps",
      note: "",
    });
    setModalOpen(false);
    flash("Added new target-role skill to your roadmap.");
  };

  return (
    <div>
      <SeekerHeader
        title="Skill Roadmap"
        description={`Plan learning milestones for your target role (${profile.targetRole}) with curated roadmap.sh resources and live status tracking.`}
        actions={
          <>
            <a
              href="https://roadmap.sh/roadmaps"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-brand hover:border-brand"
            >
              Explore roadmap.sh ↗
            </a>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="cursor-pointer rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
            >
              + Add skill goal
            </button>
          </>
        }
      />

      <ToastNotice message={notice} />

      {/* Progress Summary */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Completion" value={`${progressPct}%`} hint={`${completedCount} of ${roadmap.length} milestones`} tone="brand" />
        <KpiCard label="In progress" value={inProgressCount} hint="Active learning tracks" tone="orange" />
        <KpiCard label="Completed" value={completedCount} hint="Added to readiness" tone="brand" />
        <KpiCard label="Est. hours left" value={`${remainingHours}h`} hint="Across open items" tone="ink" />
      </div>

      {/* Progress bar */}
      <div className="mb-6 rounded-2xl border border-line bg-surface p-5">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold">
          <span className="text-ink">Overall readiness progress · {profile.targetRole}</span>
          <span className="font-mono text-brand">{progressPct}%</span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-paper" aria-hidden="true">
          <div
            className="h-full rounded-full bg-brand transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filter roadmap by status">
        {["All", "Not Started", "In Progress", "Completed"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            aria-pressed={statusFilter === st}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === st
                ? "border-brand bg-brand text-paper"
                : "border-line bg-surface text-muted hover:text-ink"
            }`}
          >
            {st} ({st === "All" ? roadmap.length : roadmap.filter((r) => r.status === st).length})
          </button>
        ))}
      </div>

      {/* Roadmap Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-soft-line bg-surface p-8 text-center text-xs text-muted md:col-span-2">
            No learning items in this status filter.
          </div>
        ) : (
          visible.map((item) => (
            <article
              key={item.id}
              className={`flex flex-col justify-between rounded-2xl border bg-surface p-5 transition-colors ${
                item.status === "Completed"
                  ? "border-brand/35"
                  : item.status === "In Progress"
                    ? "border-orange/40"
                    : "border-line"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge tone={item.priority === "High" ? "orange" : "neutral"}>
                      {item.priority} priority
                    </StatusBadge>
                    <span className="text-[11px] text-muted">
                      {item.category} · ~{item.hoursEstimate}h
                    </span>
                  </div>
                  <select
                    aria-label={`Progress status for ${item.skill}`}
                    value={item.status}
                    onChange={(e) => {
                      updateRoadmapStatus(item.id, e.target.value);
                      flash(`Marked "${item.skill}" as ${e.target.value}.`);
                    }}
                    className="rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <h2 className="mt-3 text-lg font-bold text-ink">{item.skill}</h2>
                <p className="mt-1.5 text-xs leading-5 text-muted">{item.note}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <StatusBadge
                  tone={
                    item.status === "Completed"
                      ? "brand"
                      : item.status === "In Progress"
                        ? "orange"
                        : "neutral"
                  }
                >
                  {item.status}
                </StatusBadge>
                <a
                  href={item.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-brand underline underline-offset-4 hover:opacity-80"
                >
                  {item.resourceTitle} ↗
                </a>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Add Skill Goal Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        titleId="add-skill-title"
        title="Add target-role skill goal"
        subtitle="Track a new skill gap or learning resource."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleAddGoal} className="space-y-4">
          <div>
            <label htmlFor="rm-skill" className="mb-1 block text-xs font-semibold text-ink">
              Skill name *
            </label>
            <input
              id="rm-skill"
              required
              value={form.skill}
              onChange={(e) => setForm((p) => ({ ...p, skill: e.target.value }))}
              placeholder="e.g. React Testing Library"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="rm-cat" className="mb-1 block text-xs font-semibold text-ink">
                Category
              </label>
              <input
                id="rm-cat"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rm-pri" className="mb-1 block text-xs font-semibold text-ink">
                Priority
              </label>
              <select
                id="rm-pri"
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              >
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
            <div>
              <label htmlFor="rm-hrs" className="mb-1 block text-xs font-semibold text-ink">
                Est. hours
              </label>
              <input
                id="rm-hrs"
                type="number"
                min={1}
                max={200}
                value={form.hoursEstimate}
                onChange={(e) => setForm((p) => ({ ...p, hoursEstimate: e.target.value }))}
                className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label htmlFor="rm-url" className="mb-1 block text-xs font-semibold text-ink">
              Resource link
            </label>
            <input
              id="rm-url"
              type="url"
              value={form.resourceUrl}
              onChange={(e) => setForm((p) => ({ ...p, resourceUrl: e.target.value }))}
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="rm-note" className="mb-1 block text-xs font-semibold text-ink">
              Notes
            </label>
            <textarea
              id="rm-note"
              rows={2}
              value={form.note}
              onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
              placeholder="Why this skill matters for your next role…"
              className="w-full rounded-xl border border-line bg-paper p-3 text-xs text-ink focus:border-brand focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="cursor-pointer rounded-xl border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-paper hover:opacity-90"
            >
              Add goal
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
