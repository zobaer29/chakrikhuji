"use client";

import { useState } from "react";
import { INITIAL_COMPANY_PROFILE, INITIAL_RETENTION } from "../data/companyData";
import { useCompanyWorkspace } from "../context/CompanyWorkspaceProvider";
import { CompanyHeader, ModalDialog, StatusBadge, ToastNotice } from "../ui/CompanyUI";

export default function CompanySettingsView() {
  const {
    companyProfile,
    retention,
    team,
    jobs,
    updateCompanyProfile,
    updateRetention,
    addTeamMember,
    updateTeamMemberRole,
    removeTeamMember,
    resetDemoData,
  } = useCompanyWorkspace();

  const [activeTab, setActiveTab] = useState("profile");
  const [profileForm, setProfileForm] = useState({ ...companyProfile });
  const [retentionForm, setRetentionForm] = useState({ ...retention });
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    name: "",
    email: "",
    title: "Technical Reviewer",
    role: "Reviewer",
    assignedJobs: jobs[0] ? [jobs[0].id] : [],
  });
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateCompanyProfile(profileForm);
    flash("Company profile saved (logged to Audit Logs).");
  };

  const handleSaveRetention = (e) => {
    e.preventDefault();
    updateRetention(retentionForm);
    flash("Retention & fairness policy updated (logged to Audit Logs).");
  };

  const handleInviteSubmit = (e) => {
    e.preventDefault();
    if (!inviteForm.name.trim() || !inviteForm.email.trim()) return;
    addTeamMember({
      name: inviteForm.name.trim(),
      email: inviteForm.email.trim(),
      title: inviteForm.title.trim() || "Reviewer",
      role: inviteForm.role,
      assignedJobs: inviteForm.assignedJobs,
    });
    setInviteOpen(false);
    setInviteForm({
      name: "",
      email: "",
      title: "Technical Reviewer",
      role: "Reviewer",
      assignedJobs: jobs[0] ? [jobs[0].id] : [],
    });
    flash("Team invite created in preview workspace.");
  };

  const toggleInviteJob = (jobId) => {
    setInviteForm((prev) => ({
      ...prev,
      assignedJobs: prev.assignedJobs.includes(jobId)
        ? prev.assignedJobs.filter((id) => id !== jobId)
        : [...prev.assignedJobs, jobId],
    }));
  };

  return (
    <div>
      <CompanyHeader
        title="Company & Team Settings"
        description="Maintain your organization profile, manage recruiting team roles and reviewer assignments, and configure data retention and fairness guardrails."
        actions={
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              setProfileForm({ ...INITIAL_COMPANY_PROFILE });
              setRetentionForm({ ...INITIAL_RETENTION });
              flash("Reset all preview workspace data to defaults.");
            }}
            className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-muted hover:border-orange hover:text-orange"
          >
            Reset demo data
          </button>
        }
      />

      <ToastNotice message={notice} />

      <div
        role="tablist"
        aria-label="Settings sections"
        className="mb-6 flex flex-wrap gap-2 border-b border-line pb-3"
      >
        {[
          ["profile", "Company profile"],
          ["team", `Team roles (${team.length})`],
          ["retention", "Data retention & guardrails"],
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

      {/* Tab 1: Company Profile */}
      {activeTab === "profile" && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cp-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Organization name
                </label>
                <input
                  id="cp-name"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cp-industry" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Industry
                </label>
                <input
                  id="cp-industry"
                  value={profileForm.industry}
                  onChange={(e) => setProfileForm((p) => ({ ...p, industry: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cp-size" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Company size
                </label>
                <select
                  id="cp-size"
                  value={profileForm.size}
                  onChange={(e) => setProfileForm((p) => ({ ...p, size: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                >
                  <option>1–20 employees</option>
                  <option>21–84 employees</option>
                  <option>85–150 employees</option>
                  <option>151–500 employees</option>
                  <option>500+ employees</option>
                </select>
              </div>
              <div>
                <label htmlFor="cp-location" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Headquarters & work mode
                </label>
                <input
                  id="cp-location"
                  value={profileForm.location}
                  onChange={(e) => setProfileForm((p) => ({ ...p, location: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cp-website" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Website URL
                </label>
                <input
                  id="cp-website"
                  type="url"
                  value={profileForm.website}
                  onChange={(e) => setProfileForm((p) => ({ ...p, website: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cp-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Recruiting contact email
                </label>
                <input
                  id="cp-email"
                  type="email"
                  value={profileForm.contactEmail}
                  onChange={(e) => setProfileForm((p) => ({ ...p, contactEmail: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="cp-tagline" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Candidate-facing hiring pledge
                </label>
                <input
                  id="cp-tagline"
                  value={profileForm.brandTagline}
                  onChange={(e) => setProfileForm((p) => ({ ...p, brandTagline: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="cp-desc" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  About the organization
                </label>
                <textarea
                  id="cp-desc"
                  rows={3}
                  value={profileForm.description}
                  onChange={(e) => setProfileForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper p-3.5 text-sm leading-6 text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end border-t border-line pt-4">
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
              >
                Save company profile
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tab 2: Team Roles */}
      {activeTab === "team" && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">Recruiting team & reviewers</h2>
              <p className="mt-0.5 text-xs text-muted">
                Control permissions and see which roles each reviewer is assigned to.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="cursor-pointer rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-paper hover:opacity-90"
            >
              + Invite member
            </button>
          </div>

          <div tabIndex={0} role="region" aria-label="Team members table" className="ck-table-wrap">
            <table className="ck-table ck-table-stack text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <th className="py-3 pr-4">Member</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Role permission</th>
                  <th className="px-3 py-3">Assigned jobs</th>
                  <th className="px-3 py-3">Last active</th>
                  <th className="py-3 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {team.map((member) => (
                  <tr key={member.id} className="hover:bg-paper/60">
                    <th scope="row" className="py-3.5 pr-4 font-semibold text-ink">
                      <div>
                        <p>{member.name}</p>
                        <p className="mt-0.5 text-xs font-normal text-muted">
                          {member.title} · {member.email}
                        </p>
                      </div>
                    </th>
                    <td data-label="Status" className="px-3 py-3.5">
                      <StatusBadge tone={member.status === "Active" ? "brand" : "orange"}>
                        {member.status}
                      </StatusBadge>
                    </td>
                    <td data-label="Role permission" className="px-3 py-3.5">
                      <select
                        aria-label={`Role for ${member.name}`}
                        value={member.role}
                        onChange={(e) => {
                          updateTeamMemberRole(member.id, e.target.value);
                          flash(`Updated ${member.name}'s role to ${e.target.value}.`);
                        }}
                        className="rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                      >
                        <option value="Admin">Admin</option>
                        <option value="Recruiter">Recruiter</option>
                        <option value="Hiring Manager">Hiring Manager</option>
                        <option value="Reviewer">Reviewer</option>
                      </select>
                    </td>
                    <td data-label="Assigned jobs" className="px-3 py-3.5 text-xs text-muted">
                      {member.assignedJobs.length} role(s)
                    </td>
                    <td data-label="Last active" className="px-3 py-3.5 font-mono text-[11px] text-muted">
                      {member.lastActive}
                    </td>
                    <td data-label="Action" className="py-3.5 pl-3 text-right">
                      {member.id === "tm-1" ? (
                        <span className="text-[11px] text-muted">Owner</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            removeTeamMember(member.id);
                            flash(`Removed ${member.name} from preview workspace.`);
                          }}
                          className="cursor-pointer text-xs font-semibold text-orange hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 3: Data Retention & Guardrails */}
      {activeTab === "retention" && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <form onSubmit={handleSaveRetention} className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-ink">Retention windows</h2>
              <p className="mt-0.5 text-xs text-muted">
                Automatically purge expired CV files while retaining anonymized aggregate workflow audit history.
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="ret-cv" className="mb-1.5 block text-xs font-semibold text-ink">
                    Candidate CV retention (days)
                  </label>
                  <input
                    id="ret-cv"
                    type="number"
                    min={30}
                    max={730}
                    value={retentionForm.candidateCvDays}
                    onChange={(e) =>
                      setRetentionForm((p) => ({
                        ...p,
                        candidateCvDays: Number(e.target.value) || 30,
                      }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm font-semibold text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ret-rej" className="mb-1.5 block text-xs font-semibold text-ink">
                    Rejected CV auto-archive (days)
                  </label>
                  <input
                    id="ret-rej"
                    type="number"
                    min={15}
                    max={365}
                    value={retentionForm.rejectedAutoArchiveDays}
                    onChange={(e) =>
                      setRetentionForm((p) => ({
                        ...p,
                        rejectedAutoArchiveDays: Number(e.target.value) || 15,
                      }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm font-semibold text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ret-audit" className="mb-1.5 block text-xs font-semibold text-ink">
                    Audit log retention (years)
                  </label>
                  <input
                    id="ret-audit"
                    type="number"
                    min={1}
                    max={10}
                    value={retentionForm.auditLogYears}
                    onChange={(e) =>
                      setRetentionForm((p) => ({
                        ...p,
                        auditLogYears: Number(e.target.value) || 1,
                      }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm font-semibold text-ink focus:border-brand focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-line pt-6">
              <h2 className="text-lg font-semibold text-ink">Fairness & human-in-the-loop guardrails</h2>
              <div className="mt-4 space-y-3">
                {[
                  [
                    "enableBoundaryBuffer",
                    "Enable fairness-aware boundary buffer",
                    "Hold candidates close to the shortlist cutoff for human inspection instead of auto-rejecting.",
                  ],
                  [
                    "requireOverrideReason",
                    "Require rationale when moving boundary candidates",
                    "Records reviewer reasoning inside Audit Logs whenever a protected borderline candidate changes stage.",
                  ],
                  [
                    "autoRedactDemographics",
                    "Exclude sensitive & demographic traits from scoring/reports",
                    "Ensures photos, age, gender, and personal identifiers remain outside ranking signals.",
                  ],
                  [
                    "humanApprovalForEmails",
                    "Require Approval Inbox sign-off for candidate emails",
                    "Prevents AI copilot from sending external messages automatically.",
                  ],
                  [
                    "humanApprovalForStageUpdates",
                    "Require Approval Inbox sign-off for AI stage updates",
                    "Human reviewers confirm every automated transition suggestion.",
                  ],
                ].map(([key, title, desc]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line bg-paper p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink">{title}</p>
                      <p className="mt-0.5 text-xs text-muted">{desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={retentionForm[key]}
                      onChange={(e) =>
                        setRetentionForm((p) => ({ ...p, [key]: e.target.checked }))
                      }
                      className="mt-1 h-4 w-4 shrink-0 accent-brand"
                    />
                  </label>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-orange/35 bg-orange/5 p-4">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="boundary-margin" className="font-semibold text-ink">
                    Boundary group margin below shortlist cutoff
                  </label>
                  <span className="font-mono font-bold text-orange">
                    ±{retentionForm.boundaryBufferMargin}%
                  </span>
                </div>
                <input
                  id="boundary-margin"
                  type="range"
                  min={2}
                  max={10}
                  step={1}
                  value={retentionForm.boundaryBufferMargin}
                  onChange={(e) =>
                    setRetentionForm((p) => ({
                      ...p,
                      boundaryBufferMargin: Number(e.target.value),
                    }))
                  }
                  className="mt-2 w-full accent-orange"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-line pt-4">
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
              >
                Save retention & policy settings
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Invite Team Member Modal */}
      <ModalDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        titleId="invite-member-title"
        title="Invite recruiting team member"
        subtitle="Preview only — no invitation email is actually dispatched."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleInviteSubmit} className="space-y-4">
          <div>
            <label htmlFor="inv-name" className="mb-1 block text-xs font-semibold text-ink">
              Full name *
            </label>
            <input
              id="inv-name"
              required
              value={inviteForm.name}
              onChange={(e) => setInviteForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Rashedul Karim"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="inv-email" className="mb-1 block text-xs font-semibold text-ink">
              Work email *
            </label>
            <input
              id="inv-email"
              type="email"
              required
              value={inviteForm.email}
              onChange={(e) => setInviteForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="rashedul@karmolabs.example.com"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="inv-title" className="mb-1 block text-xs font-semibold text-ink">
                Job title
              </label>
              <input
                id="inv-title"
                value={inviteForm.title}
                onChange={(e) => setInviteForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inv-role" className="mb-1 block text-xs font-semibold text-ink">
                Permission role
              </label>
              <select
                id="inv-role"
                value={inviteForm.role}
                onChange={(e) => setInviteForm((p) => ({ ...p, role: e.target.value }))}
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              >
                <option>Reviewer</option>
                <option>Recruiter</option>
                <option>Hiring Manager</option>
                <option>Admin</option>
              </select>
            </div>
          </div>
          <fieldset className="rounded-xl border border-line bg-paper p-3.5">
            <legend className="px-1 text-xs font-semibold text-ink">Assign roles</legend>
            <div className="mt-1 space-y-2">
              {jobs.map((job) => (
                <label key={job.id} className="flex cursor-pointer items-center gap-2 text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={inviteForm.assignedJobs.includes(job.id)}
                    onChange={() => toggleInviteJob(job.id)}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>{job.title}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="cursor-pointer rounded-xl border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-paper hover:opacity-90"
            >
              Add invite
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
