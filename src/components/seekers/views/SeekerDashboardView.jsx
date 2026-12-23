"use client";

import Link from "next/link";
import { useSeekerWorkspace } from "../context/SeekerWorkspaceProvider";
import { KpiCard, SeekerHeader, StatusBadge } from "../ui/SeekerUI";

export default function SeekerDashboardView() {
  const {
    profile,
    cvs,
    jobs,
    applications,
    bulletSuggestions,
    roadmap,
    reminders,
    toggleReminder,
  } = useSeekerWorkspace();

  const activeCv = cvs.find((c) => c.status === "Active") ?? cvs[0];
  const savedJobs = jobs.filter((j) => j.saved);
  const completedSkills = roadmap.filter((r) => r.status === "Completed").length;
  const inProgressSkills = roadmap.filter((r) => r.status === "In Progress").length;
  const roadmapPct =
    roadmap.length > 0 ? Math.round((completedSkills / roadmap.length) * 100) : 0;
  const pendingBullets = bulletSuggestions.filter((b) => b.status === "Pending").length;
  const activeApps = applications.filter((a) => a.stage !== "Closed");
  const openReminders = reminders.filter((r) => !r.done);

  return (
    <div>
      <SeekerHeader
        eyebrow={profile.fullName ? `${profile.fullName} · Your career` : "Your career"}
        title="Dashboard"
        description="Your job search at a glance—active applications, CV analysis status, saved roles, and skill roadmap progress."
        actions={
          <>
            <Link
              href="/seekers/cv-analyzer"
              className="inline-flex items-center justify-center rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
            >
              Analyze CV
            </Link>
            <Link
              href="/seekers/jobs"
              className="inline-flex items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-paper transition-opacity hover:opacity-90"
            >
              Find jobs →
            </Link>
          </>
        }
      />

      {/* Top KPI Grid */}
      <section aria-label="Job search overview metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Applications"
          value={activeApps.length}
          hint={`${applications.filter((a) => a.stage === "Interview" || a.stage === "Shortlisted").length} shortlisted or interviewing`}
          tone="brand"
          footer={
            <Link href="/seekers/applications" className="text-xs font-semibold text-brand hover:underline">
              Open tracker →
            </Link>
          }
        />
        <KpiCard
          label="CV Analysis"
          value={`${activeCv?.atsScore ?? 0}%`}
          hint={`Active ${activeCv?.version ?? "—"} · ${pendingBullets} suggestion(s) pending`}
          tone={pendingBullets > 0 ? "orange" : "brand"}
          footer={
            <Link href="/seekers/cv-analyzer" className="text-xs font-semibold text-brand hover:underline">
              Review suggestions →
            </Link>
          }
        />
        <KpiCard
          label="Saved jobs"
          value={savedJobs.length}
          hint="Roles bookmarked for later review"
          tone="ink"
          footer={
            <Link href="/seekers/jobs" className="text-xs font-semibold text-brand hover:underline">
              Browse saved roles →
            </Link>
          }
        />
        <KpiCard
          label="Learning progress"
          value={`${roadmapPct}%`}
          hint={`${completedSkills} completed · ${inProgressSkills} in progress`}
          tone="brand"
          footer={
            <Link href="/seekers/skill-roadmap" className="text-xs font-semibold text-brand hover:underline">
              View skill roadmap →
            </Link>
          }
        />
      </section>

      {/* CV Rewrite Highlight Callout */}
      {pendingBullets > 0 && (
        <section
          aria-label="CV analyzer callout"
          className="mt-6 flex flex-col gap-4 rounded-2xl border border-orange/35 bg-orange/5 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="orange">Action suggested</StatusBadge>
              <span className="text-xs text-muted">Active CV {activeCv?.version}</span>
            </div>
            <h2 className="mt-2 text-base font-semibold text-ink">
              {pendingBullets} AI bullet suggestion{pendingBullets === 1 ? "" : "s"} waiting for your review
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              Nothing in your CV changes automatically. Approve or dismiss each suggested rewrite side by side against your target role.
            </p>
          </div>
          <Link
            href="/seekers/cv-analyzer"
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-orange/45 bg-surface px-4 py-2.5 text-xs font-semibold text-orange transition-colors hover:bg-orange hover:text-paper"
          >
            Open CV Analyzer →
          </Link>
        </section>
      )}

      {/* Applications Table */}
      <section className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">Active applications & updates</h2>
            <p className="mt-0.5 text-xs text-muted">
              Latest stage movement across companies where you&apos;ve applied.
            </p>
          </div>
          <Link href="/seekers/applications" className="text-xs font-semibold text-brand hover:underline">
            All applications →
          </Link>
        </div>

        <div tabIndex={0} role="region" aria-label="Recent applications" className="ck-table-wrap">
          <table className="ck-table ck-table-stack text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface text-[11px] font-semibold uppercase tracking-wider text-muted">
                <th className="py-3 pr-4">Role</th>
                <th className="px-3 py-3">Stage</th>
                <th className="px-3 py-3">CV Used</th>
                <th className="px-3 py-3">Last Update</th>
                <th className="px-3 py-3 text-right">Match</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {applications.slice(0, 4).map((app) => (
                <tr key={app.id} className="transition-colors hover:bg-paper/60">
                  <th scope="row" className="py-3.5 pr-4 font-semibold text-ink">
                    <div>
                      <p>{app.role}</p>
                      <p className="mt-0.5 text-xs font-normal text-muted">{app.company}</p>
                    </div>
                  </th>
                  <td data-label="Stage" className="px-3 py-3.5">
                    <StatusBadge
                      tone={
                        app.stage === "Shortlisted" || app.stage === "Interview"
                          ? "brand"
                          : app.stage === "Closed"
                            ? "neutral"
                            : "orange"
                      }
                    >
                      {app.stage}
                    </StatusBadge>
                  </td>
                  <td data-label="CV Used" className="px-3 py-3.5 font-mono text-xs text-muted">
                    {app.cvVersion}
                  </td>
                  <td data-label="Last Update" className="px-3 py-3.5 text-xs text-muted">
                    {app.lastUpdate}
                  </td>
                  <td data-label="Match" className="px-3 py-3.5 text-right font-mono text-xs font-bold text-brand">
                    {app.matchScore}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Lower Two-Column Grid */}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {/* Saved Jobs */}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-ink">Saved jobs</h2>
            <Link href="/seekers/jobs" className="text-xs font-semibold text-brand hover:underline">
              Explore all →
            </Link>
          </div>
          {savedJobs.length === 0 ? (
            <p className="text-xs text-muted">No saved jobs yet. Bookmark opportunities in Find Jobs.</p>
          ) : (
            <ul className="divide-y divide-line">
              {savedJobs.slice(0, 4).map((job) => (
                <li key={job.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{job.title}</p>
                    <p className="truncate text-xs text-muted">
                      {job.company} · {job.location} ({job.arrangement})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-brand">{job.matchScore}%</span>
                    {job.applied ? (
                      <StatusBadge tone="brand">Applied</StatusBadge>
                    ) : (
                      <StatusBadge tone="neutral">Saved</StatusBadge>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Reminders + Roadmap Progress */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-ink">Upcoming reminders</h2>
              <Link href="/seekers/assistant" className="text-xs font-semibold text-brand hover:underline">
                Manage →
              </Link>
            </div>
            {openReminders.length === 0 ? (
              <p className="text-xs text-muted">No open reminders right now.</p>
            ) : (
              <ul className="space-y-2.5">
                {openReminders.slice(0, 3).map((rem) => (
                  <li key={rem.id} className="flex items-start gap-3 rounded-xl border border-line bg-paper p-3">
                    <input
                      type="checkbox"
                      checked={rem.done}
                      onChange={() => toggleReminder(rem.id)}
                      aria-label={`Mark reminder done: ${rem.title}`}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                    />
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="font-semibold text-ink">{rem.title}</p>
                      <p className="mt-0.5 text-muted">
                        Due {rem.dueDate} · {rem.tag}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-ink">Skill roadmap snapshot</h2>
              <span className="font-mono text-xs font-bold text-brand">{roadmapPct}%</span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-paper" aria-hidden="true">
              <div
                className="h-full rounded-full bg-brand transition-all"
                style={{ width: `${roadmapPct}%` }}
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {roadmap.slice(0, 4).map((item) => (
                <StatusBadge
                  key={item.id}
                  tone={
                    item.status === "Completed"
                      ? "brand"
                      : item.status === "In Progress"
                        ? "orange"
                        : "neutral"
                  }
                >
                  {item.skill}
                </StatusBadge>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
