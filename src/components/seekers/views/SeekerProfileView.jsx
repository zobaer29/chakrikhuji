"use client";

import { useRef, useState } from "react";
import { useSeekerWorkspace } from "../context/SeekerWorkspaceProvider";
import { SeekerHeader, StatusBadge, ToastNotice } from "../ui/SeekerUI";

export default function SeekerProfileView() {
  const {
    profile,
    cvs,
    updateProfile,
    uploadCvVersion,
    setActiveCv,
    resolveCvCorrection,
    deleteCvFile,
  } = useSeekerWorkspace();

  const [activeTab, setActiveTab] = useState("profile");
  const [form, setForm] = useState({ ...profile });
  const [skillInput, setSkillInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef(null);
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3500);
  };

  const pendingCorrections = cvs.flatMap((cv) =>
    cv.corrections
      .filter((c) => !c.resolved)
      .map((cor) => ({ ...cor, cvId: cv.id, version: cv.version, fileName: cv.fileName })),
  );

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateProfile(form);
    flash("Career profile updated in preview workspace.");
  };

  const handleAddSkill = () => {
    const val = skillInput.trim();
    if (!val) return;
    if (!form.skills.includes(val)) {
      const next = [...form.skills, val];
      setForm((p) => ({ ...p, skills: next }));
      updateProfile({ skills: next });
    }
    setSkillInput("");
  };

  const handleRemoveSkill = (skill) => {
    const next = form.skills.filter((s) => s !== skill);
    setForm((p) => ({ ...p, skills: next }));
    updateProfile({ skills: next });
  };

  const handleFilePick = (fileList) => {
    const file = Array.from(fileList || []).find((f) => /\.(pdf|docx?)$/i.test(f.name));
    if (!file) {
      flash("Please select a PDF, DOC, or DOCX CV file.");
      return;
    }
    const kb = Math.max(12, Math.round(file.size / 1024));
    const created = uploadCvVersion(file.name, `${kb} KB`);
    flash(`Uploaded ${created.fileName} as active version ${created.version} (stays 100% on device).`);
  };

  return (
    <div>
      <SeekerHeader
        title="My CVs & Profile"
        description="Maintain your career profile, upload PDF or DOCX CVs, review parsing corrections, and track version history."
        actions={
          <button
            type="button"
            onClick={() => setActiveTab("cvs")}
            className="cursor-pointer rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
          >
            + Upload new CV
          </button>
        }
      />

      <ToastNotice message={notice} />

      <div
        role="tablist"
        aria-label="Profile and CV sections"
        className="mb-6 flex flex-wrap gap-2 border-b border-line pb-3"
      >
        {[
          ["profile", "Profile & preferences"],
          ["cvs", `CV upload & versions (${cvs.length})`],
          ["corrections", `Parsing corrections (${pendingCorrections.length})`],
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

      {/* Tab 1: Profile */}
      {activeTab === "profile" && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sp-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Full name
                </label>
                <input
                  id="sp-name"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sp-target" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Target role
                </label>
                <input
                  id="sp-target"
                  value={form.targetRole}
                  onChange={(e) => setForm((p) => ({ ...p, targetRole: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="sp-headline" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Professional headline
                </label>
                <input
                  id="sp-headline"
                  value={form.headline}
                  onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sp-loc" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Location
                </label>
                <input
                  id="sp-loc"
                  value={form.location}
                  onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sp-arr" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Preferred work arrangement
                </label>
                <select
                  id="sp-arr"
                  value={form.preferredArrangement}
                  onChange={(e) => setForm((p) => ({ ...p, preferredArrangement: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                >
                  <option>Hybrid</option>
                  <option>Remote</option>
                  <option>On-site</option>
                </select>
              </div>
              <div>
                <label htmlFor="sp-exp" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Experience (years)
                </label>
                <input
                  id="sp-exp"
                  type="number"
                  step="0.5"
                  min={0}
                  value={form.yearsExperience}
                  onChange={(e) => setForm((p) => ({ ...p, yearsExperience: Number(e.target.value) || 0 }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sp-salary" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Expected range
                </label>
                <input
                  id="sp-salary"
                  value={form.salaryExpectation}
                  onChange={(e) => setForm((p) => ({ ...p, salaryExpectation: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="sp-summary" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">
                  Summary
                </label>
                <textarea
                  id="sp-summary"
                  rows={3}
                  value={form.summary}
                  onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper p-3.5 text-sm leading-6 text-ink focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            {/* Skills */}
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Core skills
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {form.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-xs font-semibold text-brand"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove skill ${skill}`}
                      className="cursor-pointer opacity-75 hover:opacity-100"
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
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add skill (e.g. Playwright)"
                  aria-label="Add a skill"
                  className="flex-1 rounded-xl border border-line bg-paper px-3.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="cursor-pointer rounded-xl border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Experience History */}
            <div className="border-t border-line pt-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Experience highlights
              </h2>
              <div className="mt-3 space-y-3">
                {profile.experience.map((exp) => (
                  <article key={exp.id} className="rounded-xl border border-line bg-paper p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-ink">
                        {exp.role} · <span className="font-medium text-brand">{exp.company}</span>
                      </p>
                      <span className="font-mono text-muted">{exp.period}</span>
                    </div>
                    <p className="mt-1.5 leading-5 text-muted">{exp.highlight}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="flex justify-end border-t border-line pt-4">
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-brand px-5 py-2.5 text-xs font-semibold text-paper hover:opacity-90"
              >
                Save profile
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tab 2: CV Upload & Version History */}
      {activeTab === "cvs" && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFilePick(e.dataTransfer.files);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-9 text-center transition-colors ${
                isDragging
                  ? "border-brand bg-brand/10"
                  : "border-soft-line bg-paper/60 hover:border-brand"
              }`}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx,application/pdf"
                onChange={(e) => handleFilePick(e.target.files)}
                className="sr-only"
              />
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-2xl font-light text-brand">
                ↑
              </span>
              <p className="mt-3 text-sm font-semibold text-ink">
                Drop a new PDF or DOCX CV, or click to browse
              </p>
              <p className="mt-1 text-xs text-muted">
                Stays 100% in your browser — adds a new version to your history below.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-ink">Version history</h2>
            <div tabIndex={0} role="region" aria-label="CV version history" className="ck-table-wrap">
              <table className="ck-table ck-table-stack text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="py-3 pr-4">Version & File</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Parsing</th>
                    <th className="px-3 py-3">Uploaded</th>
                    <th className="px-3 py-3 text-right">ATS Score</th>
                    <th className="py-3 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {cvs.map((cv) => (
                    <tr key={cv.id} className="hover:bg-paper/60">
                      <th scope="row" className="py-3.5 pr-4 font-semibold text-ink">
                        <div>
                          <p className="font-mono text-xs">{cv.version} · {cv.fileName}</p>
                          <p className="mt-0.5 text-[11px] font-normal text-muted">
                            {cv.format} · {cv.size}
                          </p>
                        </div>
                      </th>
                      <td data-label="Status" className="px-3 py-3.5">
                        <StatusBadge tone={cv.status === "Active" ? "brand" : "neutral"}>
                          {cv.status}
                        </StatusBadge>
                      </td>
                      <td data-label="Parsing" className="px-3 py-3.5">
                        <StatusBadge tone={cv.parsingStatus === "Needs Review" ? "orange" : "brand"}>
                          {cv.parsingStatus}
                        </StatusBadge>
                      </td>
                      <td data-label="Uploaded" className="px-3 py-3.5 font-mono text-[11px] text-muted">
                        {cv.uploadedAt}
                      </td>
                      <td data-label="ATS Score" className="px-3 py-3.5 text-right font-mono text-xs font-bold text-brand">
                        {cv.atsScore}%
                      </td>
                      <td data-label="Actions" className="py-3.5 pl-3 text-right">
                        <div className="inline-flex items-center gap-3">
                          {cv.status !== "Active" && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveCv(cv.id);
                                flash(`Set ${cv.version} as your active CV.`);
                              }}
                              className="cursor-pointer text-xs font-semibold text-brand hover:underline"
                            >
                              Set active
                            </button>
                          )}
                          {cvs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                deleteCvFile(cv.id);
                                flash(`Removed ${cv.version} (${cv.fileName}) from preview.`);
                              }}
                              className="cursor-pointer text-xs font-semibold text-orange hover:underline"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: Parsing Corrections */}
      {activeTab === "corrections" && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">Extracted field review</h2>
          <p className="mt-0.5 mb-5 text-xs text-muted">
            Verify details extracted from your PDF or DOCX before recruiters see them.
          </p>
          {cvs.every((c) => c.corrections.length === 0) ? (
            <p className="text-xs text-muted">No parsing corrections queued.</p>
          ) : (
            <div className="space-y-3">
              {cvs.flatMap((cv) =>
                cv.corrections.map((cor) => (
                  <article key={cor.id} className="rounded-xl border border-line bg-paper p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-muted">
                        {cv.version} · {cv.fileName}
                      </span>
                      <StatusBadge tone={cor.resolved ? "brand" : "orange"}>
                        {cor.resolved ? "Resolved" : "Review needed"}
                      </StatusBadge>
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-ink">{cor.field}</h3>
                    <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                      <div className="rounded-lg border border-line bg-surface p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                          Extracted text
                        </p>
                        <p className="mt-1 font-mono text-ink">{cor.extracted}</p>
                      </div>
                      <div className="rounded-lg border border-brand/30 bg-brand/5 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
                          Suggested correction
                        </p>
                        <p className="mt-1 font-mono font-semibold text-ink">{cor.corrected}</p>
                      </div>
                    </div>
                    {!cor.resolved && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            resolveCvCorrection(cv.id, cor.id, true);
                            flash(`Applied correction for ${cor.field}.`);
                          }}
                          className="cursor-pointer rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-paper hover:opacity-90"
                        >
                          Accept fix
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            resolveCvCorrection(cv.id, cor.id, false);
                            flash(`Kept extracted value for ${cor.field}.`);
                          }}
                          className="cursor-pointer rounded-lg border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-orange hover:text-orange"
                        >
                          Keep extracted
                        </button>
                      </div>
                    )}
                  </article>
                )),
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
