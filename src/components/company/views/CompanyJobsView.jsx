"use client";

import { useState } from "react";
import { useCompanyWorkspace } from "../context/CompanyWorkspaceProvider";
import { CompanyHeader, ModalDialog, StatusBadge, ToastNotice } from "../ui/CompanyUI";

const WEIGHT_LABELS = [
  ["skills", "Skills & Technical Fit"],
  ["experience", "Relevant Experience"],
  ["domainFit", "Domain & Impact Evidence"],
  ["communication", "Communication & Clarity"],
];

function bumpVersion(ver) {
  const match = /^v(\d+)\.(\d+)$/.exec(ver ?? "v1.0");
  if (!match) return "v1.1";
  return `v${match[1]}.${Number(match[2]) + 1}`;
}

const DEFAULT_WEIGHTS = { skills: 40, experience: 30, domainFit: 20, communication: 10 };

export default function CompanyJobsView() {
  const { jobs, jobsLoading, jobsError, candidates, addJob, updateJob } = useCompanyWorkspace();
  const [selectedId, setSelectedId] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("details");
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [notice, setNotice] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [preferredInput, setPreferredInput] = useState("");

  // Local draft for criteria weights editing (per selected job)
  const selectedJob = jobs.find((j) => j.id === selectedId) ?? jobs[0];
  const [weightDraftState, setWeightDraftState] = useState({ jobId: "", weights: DEFAULT_WEIGHTS });
  const weightDraft =
    selectedJob && weightDraftState.jobId === selectedJob.id
      ? weightDraftState.weights
      : (selectedJob?.weights ?? DEFAULT_WEIGHTS);
  const setWeightDraft = (updater) => {
    const jobId = selectedJob?.id ?? "";
    setWeightDraftState((prev) => {
      const base =
        prev.jobId === jobId ? prev.weights : (selectedJob?.weights ?? DEFAULT_WEIGHTS);
      const next = typeof updater === "function" ? updater(base) : updater;
      return { jobId, weights: next };
    });
  };

  // New job modal form state
  const [newJobForm, setNewJobForm] = useState({
    title: "",
    department: "Engineering",
    location: "Dhaka · Hybrid",
    employmentType: "Full-time",
    salaryRange: "BDT 100k – 150k / mo",
    shortlistLimit: 5,
    summary: "",
    requiredSkills: "React, TypeScript, SQL",
    minExperienceYears: 2,
  });

  const selectJob = (job) => {
    setSelectedId(job.id);
    setWeightDraftState({ jobId: job.id, weights: { ...(job.weights ?? DEFAULT_WEIGHTS) } });
    setNotice("");
  };

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const filteredJobs = jobs.filter((job) => {
    const matchesStatus = statusFilter === "All" || job.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      job.title.toLowerCase().includes(q) ||
      job.department.toLowerCase().includes(q) ||
      job.requiredSkills.some((s) => s.toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  const totalWeight = Object.values(weightDraft).reduce((sum, v) => sum + Number(v || 0), 0);

  const handleSaveWeights = () => {
    if (!selectedJob || totalWeight !== 100) return;
    const nextVersion = bumpVersion(selectedJob.criteriaVersion);
    updateJob(
      selectedJob.id,
      { weights: { ...weightDraft }, criteriaVersion: nextVersion },
      {
        action: `Updated evaluation weights (${selectedJob.criteriaVersion} → ${nextVersion})`,
        detail: `Skills ${weightDraft.skills}%, Experience ${weightDraft.experience}%, Domain ${weightDraft.domainFit}%, Communication ${weightDraft.communication}%.`,
      },
    );
    flash(`Saved weights & bumped criteria version to ${nextVersion} (recorded in Audit Logs).`);
  };

  const handleAutoBalance = () => {
    if (totalWeight === 0) {
      setWeightDraft({ skills: 25, experience: 25, domainFit: 25, communication: 25 });
      return;
    }
    const entries = Object.entries(weightDraft);
    const scaled = entries.map(([k, v]) => [k, Math.round((v / totalWeight) * 100)]);
    const diff = 100 - scaled.reduce((s, [, v]) => s + v, 0);
    scaled[0][1] += diff;
    setWeightDraft(Object.fromEntries(scaled));
  };

  const handleAddSkill = (kind) => {
    if (!selectedJob) return;
    const value = (kind === "required" ? skillInput : preferredInput).trim();
    if (!value) return;
    const key = kind === "required" ? "requiredSkills" : "preferredSkills";
    if (!selectedJob[key].includes(value)) {
      updateJob(
        selectedJob.id,
        { [key]: [...selectedJob[key], value] },
        {
          action: `Added ${kind} skill`,
          detail: `Added "${value}" to ${selectedJob.title}.`,
        },
      );
      flash(`Added "${value}" to ${kind} skills.`);
    }
    if (kind === "required") setSkillInput("");
    else setPreferredInput("");
  };

  const handleRemoveSkill = (kind, skill) => {
    if (!selectedJob) return;
    const key = kind === "required" ? "requiredSkills" : "preferredSkills";
    updateJob(selectedJob.id, {
      [key]: selectedJob[key].filter((s) => s !== skill),
    });
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!newJobForm.title.trim() || creating) return;
    setCreating(true);
    setCreateError("");
    try {
      const created = await addJob({
        title: newJobForm.title.trim(),
        department: newJobForm.department,
        location: newJobForm.location.trim(),
        employmentType: newJobForm.employmentType,
        salaryRange: newJobForm.salaryRange.trim(),
        status: "Active",
        closingDate: "2027-02-15",
        shortlistLimit: Number(newJobForm.shortlistLimit) || 5,
        summary:
          newJobForm.summary.trim() ||
          "Role description draft created in company workspace.",
        requiredSkills: newJobForm.requiredSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        preferredSkills: [],
        filters: {
          minExperienceYears: Number(newJobForm.minExperienceYears) || 0,
          workAuthorization: "Bangladesh / Remote",
          portfolioRequired: false,
          educationFloor: "Not restricted",
          excludeKeywords: "None configured",
        },
        weights: { skills: 40, experience: 30, domainFit: 20, communication: 10 },
      });
      selectJob(created);
      setCreateOpen(false);
      setNewJobForm({
        title: "",
        department: "Engineering",
        location: "Dhaka · Hybrid",
        employmentType: "Full-time",
        salaryRange: "BDT 100k – 150k / mo",
        shortlistLimit: 5,
        summary: "",
        requiredSkills: "React, TypeScript, SQL",
        minExperienceYears: 2,
      });
      flash(`Saved "${created.title}" to database with criteria ${created.criteriaVersion}.`);
    } catch (err) {
      setCreateError(err?.message || "Failed to create job opening.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <CompanyHeader
        title="Jobs"
        description="Manage job descriptions, required and preferred skills, eligibility pre-review filters, and versioned evaluation weights."
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="cursor-pointer rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-paper transition-opacity hover:opacity-90"
          >
            + Create new job
          </button>
        }
      />

      <ToastNotice message={notice} />

      {jobsError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-orange/40 bg-orange/10 px-4 py-3 text-xs font-medium text-ink"
        >
          {jobsError}
        </div>
      )}

      {jobsLoading && (
        <p className="mb-4 text-xs text-muted">Syncing saved jobs from backend…</p>
      )}

      {/* Search & Status Filters */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <label htmlFor="jobs-search" className="sr-only">
            Search jobs
          </label>
          <input
            id="jobs-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, department, or skill…"
            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter jobs by status">
          {["All", "Active", "Draft", "Paused"].map((st) => (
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
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail Grid */}
      <div className="grid gap-6 lg:grid-cols-[320px_1fr] xl:grid-cols-[350px_1fr]">
        {/* Role List */}
        <div className="space-y-3" aria-label="Job list">
          {filteredJobs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-soft-line bg-surface p-6 text-center text-xs text-muted">
              {jobsLoading ? (
                "Loading jobs from MongoDB…"
              ) : jobs.length === 0 ? (
                <div className="space-y-3">
                  <p>No job openings saved yet.</p>
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="cursor-pointer rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-paper hover:opacity-90"
                  >
                    + Create your first job
                  </button>
                </div>
              ) : (
                "No roles match your current filter."
              )}
            </div>
          ) : (
            filteredJobs.map((job) => {
              const count = candidates.filter((c) => c.jobId === job.id).length;
              const isSelected = selectedJob?.id === job.id;
              return (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => selectJob(job)}
                  className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                    isSelected
                      ? "border-brand bg-surface shadow-sm ring-1 ring-brand/25"
                      : "border-line bg-surface/70 hover:border-soft-line hover:bg-surface"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge
                      tone={
                        job.status === "Active"
                          ? "brand"
                          : job.status === "Paused"
                            ? "orange"
                            : "neutral"
                      }
                    >
                      {job.status}
                    </StatusBadge>
                    <span className="font-mono text-[11px] text-muted">
                      {job.criteriaVersion}
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-sm font-bold text-ink">{job.title}</h2>
                  <p className="mt-0.5 text-xs text-muted">
                    {job.department} · {job.location}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11px] text-muted">
                    <span>{count} candidates</span>
                    <span>Shortlist cap: {job.shortlistLimit}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Role Editor */}
        {selectedJob && (
          <section className="min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    tone={
                      selectedJob.status === "Active"
                        ? "brand"
                        : selectedJob.status === "Paused"
                          ? "orange"
                          : "neutral"
                    }
                  >
                    {selectedJob.status}
                  </StatusBadge>
                  <span className="font-mono text-xs text-muted">
                    Criteria {selectedJob.criteriaVersion}
                  </span>
                  <span className="text-xs text-muted">
                    · Closes {selectedJob.closingDate}
                  </span>
                </div>
                <h2 className="mt-2 text-xl font-bold text-ink sm:text-2xl">
                  {selectedJob.title}
                </h2>
                <p className="mt-1 text-xs text-muted">
                  {selectedJob.department} · {selectedJob.location} · {selectedJob.employmentType} · {selectedJob.salaryRange}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="role-status" className="sr-only">
                  Role status
                </label>
                <select
                  id="role-status"
                  value={selectedJob.status}
                  onChange={(e) => {
                    updateJob(
                      selectedJob.id,
                      { status: e.target.value },
                      {
                        action: `Changed job status → ${e.target.value}`,
                        detail: `Updated listing state for ${selectedJob.title}.`,
                      },
                    );
                    flash(`Updated status to ${e.target.value}.`);
                  }}
                  className="rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                >
                  <option value="Active">Active</option>
                  <option value="Draft">Draft</option>
                  <option value="Paused">Paused</option>
                </select>
              </div>
            </div>

            {/* Editor Sub-tabs */}
            <div
              role="tablist"
              aria-label="Job configuration sections"
              className="mt-5 flex flex-wrap gap-2 border-b border-line pb-3"
            >
              {[
                ["details", "Job description & skills"],
                ["filters", "Pre-review filters"],
                ["weights", "Criteria weights"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => setActiveTab(id)}
                  className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    activeTab === id
                      ? "bg-brand text-paper"
                      : "bg-paper text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Tab 1: Description & Skills */}
            {activeTab === "details" && (
              <div className="mt-5 space-y-6">
                <div>
                  <label htmlFor="job-summary" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                    Role summary
                  </label>
                  <textarea
                    id="job-summary"
                    rows={3}
                    value={selectedJob.summary}
                    onChange={(e) => updateJob(selectedJob.id, { summary: e.target.value })}
                    className="w-full rounded-xl border border-line bg-paper p-3.5 text-sm leading-6 text-ink focus:border-brand focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="shortlist-cap" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Shortlist target limit
                    </label>
                    <input
                      id="shortlist-cap"
                      type="number"
                      min={1}
                      max={50}
                      value={selectedJob.shortlistLimit}
                      onChange={(e) =>
                        updateJob(selectedJob.id, {
                          shortlistLimit: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm font-semibold text-ink focus:border-brand focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-muted">
                      Candidates just below this cutoff enter the fairness boundary group.
                    </p>
                  </div>
                  <div>
                    <label htmlFor="salary-band" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Compensation range
                    </label>
                    <input
                      id="salary-band"
                      type="text"
                      value={selectedJob.salaryRange}
                      onChange={(e) => updateJob(selectedJob.id, { salaryRange: e.target.value })}
                      className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>

                {/* Required Skills */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Required skills
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {selectedJob.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-xs font-semibold text-brand"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill("required", skill)}
                          aria-label={`Remove required skill ${skill}`}
                          className="cursor-pointer opacity-70 hover:opacity-100"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddSkill("required");
                        }
                      }}
                      placeholder="Add required skill (e.g. GraphQL)"
                      aria-label="New required skill"
                      className="flex-1 rounded-xl border border-line bg-paper px-3.5 py-2 text-xs text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSkill("required")}
                      className="cursor-pointer rounded-xl border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Preferred Skills */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Preferred skills
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {selectedJob.preferredSkills.length === 0 ? (
                      <span className="text-xs text-muted">None listed yet.</span>
                    ) : (
                      selectedJob.preferredSkills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1 text-xs font-medium text-ink"
                        >
                          {skill}
                          <button
                            type="button"
                            onClick={() => handleRemoveSkill("preferred", skill)}
                            aria-label={`Remove preferred skill ${skill}`}
                            className="cursor-pointer text-muted hover:text-orange"
                          >
                            ×
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={preferredInput}
                      onChange={(e) => setPreferredInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddSkill("preferred");
                        }
                      }}
                      placeholder="Add preferred skill (e.g. Storybook)"
                      aria-label="New preferred skill"
                      className="flex-1 rounded-xl border border-line bg-paper px-3.5 py-2 text-xs text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSkill("preferred")}
                      className="cursor-pointer rounded-xl border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Pre-review Filters */}
            {activeTab === "filters" && (
              <div className="mt-5 space-y-5">
                <div className="rounded-xl border border-brand/25 bg-brand/5 p-4 text-xs leading-5 text-ink">
                  <strong className="text-brand">Fairness safeguard:</strong> Pre-review eligibility filters only support job-relevant requirements. Protected or demographic attributes (age, gender, photo, university prestige) are strictly excluded.
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="min-exp" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Minimum relevant experience (years)
                    </label>
                    <input
                      id="min-exp"
                      type="number"
                      min={0}
                      max={20}
                      value={selectedJob.filters.minExperienceYears}
                      onChange={(e) =>
                        updateJob(selectedJob.id, {
                          filters: {
                            ...selectedJob.filters,
                            minExperienceYears: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="work-auth" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Work location / authorization
                    </label>
                    <input
                      id="work-auth"
                      type="text"
                      value={selectedJob.filters.workAuthorization}
                      onChange={(e) =>
                        updateJob(selectedJob.id, {
                          filters: {
                            ...selectedJob.filters,
                            workAuthorization: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="edu-floor" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Education baseline
                    </label>
                    <select
                      id="edu-floor"
                      value={selectedJob.filters.educationFloor}
                      onChange={(e) =>
                        updateJob(selectedJob.id, {
                          filters: {
                            ...selectedJob.filters,
                            educationFloor: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                    >
                      <option>Not restricted</option>
                      <option>B.Sc. or equivalent practical experience</option>
                      <option>Relevant diploma or bootcamp</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-line bg-paper px-4 py-3">
                    <div>
                      <p className="text-xs font-semibold text-ink">Portfolio / GitHub required</p>
                      <p className="text-[11px] text-muted">Flag missing work samples for follow-up</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedJob.filters.portfolioRequired}
                      onChange={(e) =>
                        updateJob(selectedJob.id, {
                          filters: {
                            ...selectedJob.filters,
                            portfolioRequired: e.target.checked,
                          },
                        })
                      }
                      aria-label="Require portfolio or GitHub link"
                      className="h-4 w-4 accent-brand"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      updateJob(
                        selectedJob.id,
                        { filters: { ...selectedJob.filters } },
                        {
                          action: "Updated pre-review eligibility filters",
                          detail: `Min exp: ${selectedJob.filters.minExperienceYears} yrs, Portfolio required: ${selectedJob.filters.portfolioRequired ? "Yes" : "No"}.`,
                        },
                      );
                      flash("Pre-review filters saved and logged.");
                    }}
                    className="cursor-pointer rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
                  >
                    Save eligibility filters
                  </button>
                </div>
              </div>
            )}

            {/* Tab 3: Criteria Weights */}
            {activeTab === "weights" && (
              <div className="mt-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">Evaluation weight distribution</p>
                    <p className="text-xs text-muted">
                      Adjust sliders so total equals exactly 100%. Saving bumps the criteria version automatically.
                    </p>
                  </div>
                  <StatusBadge tone={totalWeight === 100 ? "brand" : "orange"}>
                    Total: {totalWeight}%
                  </StatusBadge>
                </div>

                <div className="space-y-4 rounded-xl border border-line bg-paper p-5">
                  {WEIGHT_LABELS.map(([key, label]) => (
                    <div key={key}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <label htmlFor={`weight-${key}`} className="font-semibold text-ink">
                          {label}
                        </label>
                        <span className="font-mono font-bold text-brand">
                          {weightDraft[key]}%
                        </span>
                      </div>
                      <input
                        id={`weight-${key}`}
                        type="range"
                        min={0}
                        max={80}
                        step={5}
                        value={weightDraft[key]}
                        onChange={(e) =>
                          setWeightDraft((prev) => ({
                            ...prev,
                            [key]: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-brand"
                      />
                    </div>
                  ))}
                </div>

                {/* Stacked preview bar */}
                <div className="overflow-hidden rounded-full border border-line bg-paper" aria-hidden="true">
                  <div className="flex h-3 w-full">
                    <div className="bg-brand transition-all" style={{ width: `${weightDraft.skills}%` }} />
                    <div className="bg-brand/65 transition-all" style={{ width: `${weightDraft.experience}%` }} />
                    <div className="bg-orange transition-all" style={{ width: `${weightDraft.domainFit}%` }} />
                    <div className="bg-soft-line transition-all" style={{ width: `${weightDraft.communication}%` }} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleAutoBalance}
                    className="cursor-pointer rounded-xl border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                  >
                    Auto-balance to 100%
                  </button>
                  <button
                    type="button"
                    disabled={totalWeight !== 100}
                    onClick={handleSaveWeights}
                    className="cursor-pointer rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-paper transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Save new criteria version ({bumpVersion(selectedJob.criteriaVersion)})
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Create Job Modal */}
      <ModalDialog
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setCreateError("");
        }}
        titleId="create-job-title"
        title="Create new job opening"
        subtitle="Saves this role to MongoDB with initial criteria v1.0."
      >
        <form onSubmit={handleCreateJob} className="space-y-4">
          {createError && (
            <div
              role="alert"
              className="rounded-xl border border-orange/40 bg-orange/10 px-3.5 py-2.5 text-xs font-medium text-ink"
            >
              {createError}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="new-job-title" className="mb-1 block text-xs font-semibold text-ink">
                Job title *
              </label>
              <input
                id="new-job-title"
                required
                value={newJobForm.title}
                onChange={(e) => setNewJobForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. QA Automation Engineer"
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="new-job-dept" className="mb-1 block text-xs font-semibold text-ink">
                Department
              </label>
              <select
                id="new-job-dept"
                value={newJobForm.department}
                onChange={(e) => setNewJobForm((p) => ({ ...p, department: e.target.value }))}
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              >
                <option>Engineering</option>
                <option>Design</option>
                <option>Product</option>
                <option>Operations</option>
                <option>Growth & Sales</option>
              </select>
            </div>
            <div>
              <label htmlFor="new-job-loc" className="mb-1 block text-xs font-semibold text-ink">
                Location
              </label>
              <input
                id="new-job-loc"
                value={newJobForm.location}
                onChange={(e) => setNewJobForm((p) => ({ ...p, location: e.target.value }))}
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="new-job-salary" className="mb-1 block text-xs font-semibold text-ink">
                Salary range
              </label>
              <input
                id="new-job-salary"
                value={newJobForm.salaryRange}
                onChange={(e) => setNewJobForm((p) => ({ ...p, salaryRange: e.target.value }))}
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="new-job-cap" className="mb-1 block text-xs font-semibold text-ink">
                Shortlist limit
              </label>
              <input
                id="new-job-cap"
                type="number"
                min={1}
                max={30}
                value={newJobForm.shortlistLimit}
                onChange={(e) => setNewJobForm((p) => ({ ...p, shortlistLimit: e.target.value }))}
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="new-job-skills" className="mb-1 block text-xs font-semibold text-ink">
                Required skills (comma separated)
              </label>
              <input
                id="new-job-skills"
                value={newJobForm.requiredSkills}
                onChange={(e) => setNewJobForm((p) => ({ ...p, requiredSkills: e.target.value }))}
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="new-job-summary" className="mb-1 block text-xs font-semibold text-ink">
                Job description summary
              </label>
              <textarea
                id="new-job-summary"
                rows={3}
                value={newJobForm.summary}
                onChange={(e) => setNewJobForm((p) => ({ ...p, summary: e.target.value }))}
                placeholder="Outline key responsibilities and outcomes…"
                className="w-full rounded-xl border border-line bg-paper p-3 text-sm text-ink focus:border-brand focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => {
                setCreateOpen(false);
                setCreateError("");
              }}
              className="cursor-pointer rounded-xl border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="cursor-pointer rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-paper hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creating ? "Saving…" : "Create role"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
