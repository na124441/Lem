import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, CheckCircle2, Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { saveEngineerProfile } from '@/services/marketplaceService';
import {
  deleteSolverPortfolio,
  saveSolverPortfolio,
} from '@/services/ecosystemService';
import {
  COMMON_TECH_SKILLS,
  ENGINEERING_DISCIPLINES,
  type PortfolioLink,
} from '@/types/marketplace';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  MultiChipSelect,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';

export function EngineerProfilePage() {
  const navigate = useNavigate();
  const { profile, engineer, skills, certifications, portfolios, refreshProfile } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [education, setEducation] = useState('');
  const [bio, setBio] = useState('');
  const [headline, setHeadline] = useState('');
  const [disciplines, setDisciplines] = useState<string[]>(['Software Engineering']);
  const [experience, setExperience] = useState('');
  const [availability, setAvailability] = useState('Available');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState('');
  const [portfolioLinks, setPortfolioLinks] = useState<PortfolioLink[]>([]);

  // Normalized Portfolio Project Form
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projRepo, setProjRepo] = useState('');
  const [projTechs, setProjTechs] = useState('');
  const [projOutcomes, setProjOutcomes] = useState('');

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name);
    setPhone(profile.phone ?? '');
    setLocation(profile.location ?? '');
    setBio(profile.bio ?? '');
    setEducation(engineer?.education ?? '');
    setHeadline(engineer?.headline ?? '');
    setDisciplines(
      engineer?.disciplines && engineer.disciplines.length > 0
        ? engineer.disciplines
        : engineer?.discipline
          ? [engineer.discipline]
          : ['Software Engineering']
    );
    setExperience(engineer?.experience ?? '');
    setAvailability(engineer?.availability ?? 'Available');
    setGithubUrl(engineer?.github_url ?? '');
    setLinkedinUrl(engineer?.linkedin_url ?? '');
    setWebsiteUrl(engineer?.website_url ?? '');
    setSelectedSkills(skills.map((s) => s.skill_name));
    setPortfolioLinks(engineer?.portfolio_links ?? []);
  }, [profile, engineer, skills]);

  if (!profile) return null;

  const stages = [
    {
      label: '1. Identity & Links',
      done: Boolean(displayName.trim() && location.trim() && (githubUrl || linkedinUrl || websiteUrl)),
    },
    {
      label: '2. Disciplines',
      done: disciplines.length > 0 && Boolean(education.trim() || experience.trim()),
    },
    {
      label: '3. Technical Skills',
      done: selectedSkills.length > 0,
    },
    {
      label: '4. Portfolio',
      done: portfolios.length > 0 || portfolioLinks.some((p) => p.url.trim()),
    },
    {
      label: '5. SkillGate Certified',
      done: certifications.some((c) => c.status === 'Active'),
    },
  ];
  const progressPct = Math.round(
    (stages.filter((s) => s.done).length / stages.length) * 100
  );

  const addCustomSkill = () => {
    const t = customSkill.trim();
    if (!t || selectedSkills.includes(t)) return;
    setSelectedSkills([...selectedSkills, t]);
    setCustomSkill('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      await saveEngineerProfile(
        profile.id,
        {
          display_name: displayName,
          location,
          bio,
          ...(phone.trim() ? { phone: phone.trim() } : {}),
        },
        {
          headline,
          discipline: disciplines[0] ?? 'Software Engineering',
          disciplines,
          education: education.trim() || null,
          experience,
          availability,
          github_url: githubUrl || null,
          linkedin_url: linkedinUrl || null,
          website_url: websiteUrl || null,
          portfolio_links: portfolioLinks,
          onboarding_step: stages.filter((s) => s.done).length,
        },
        selectedSkills
      );
      await refreshProfile();
      setSavedMsg('Solver profile & engineering disciplines saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPortfolioProject = async () => {
    if (!projTitle.trim() || !projDesc.trim()) return;
    setSaving(true);
    try {
      await saveSolverPortfolio(profile.id, {
        title: projTitle.trim(),
        description: projDesc.trim(),
        role_summary: 'Lead Engineer',
        technologies: projTechs
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        repo_url: projRepo.trim() || null,
        live_url: null,
        outcomes: projOutcomes.trim() || null,
      });
      setProjTitle('');
      setProjDesc('');
      setProjRepo('');
      setProjTechs('');
      setProjOutcomes('');
      await refreshProfile();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">Solver Onboarding, Profile &amp; Portfolio</h1>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            Complete all 5 stages to maximize eligibility across LEM engineering gigs.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="mint"
          onClick={() => navigate('/engineer/skillgate')}
        >
          <Award className="h-3.5 w-3.5" />
          Open SkillGate
        </Button>
      </div>

      {/* 5-Stage Progress Tracker */}
      <Card tone="white" className="space-y-3 text-[#111310]">
        <div className="flex items-center justify-between text-xs font-bold">
          <span>Solver Qualification Progress</span>
          <Badge variant="lime">{progressPct}% Complete</Badge>
        </div>
        <div className="grid gap-2 sm:grid-cols-5">
          {stages.map((st) => (
            <div
              key={st.label}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-bold ${
                st.done
                  ? 'border-emerald-500/30 bg-[#CBE6D4] text-[#111310]'
                  : 'border-black/10 bg-black/[0.03] text-zinc-500'
              }`}
            >
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${st.done ? 'text-emerald-700' : 'text-zinc-400'}`}
              />
              <span className="truncate">{st.label}</span>
            </div>
          ))}
        </div>
      </Card>

      {savedMsg && (
        <div className="rounded-2xl bg-[#CBE6D4] px-4 py-2.5 text-xs font-bold text-[#111310]">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Stage 1 &amp; 2 — Identity, Education &amp; Disciplines</h2>
            <Button type="submit" size="sm" variant="accent" disabled={saving}>
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Profile'}
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel required>Full Name</FieldLabel>
              <input
                type="text"
                required
                className={inputBaseClass}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Phone Number</FieldLabel>
              <input
                type="tel"
                className={inputBaseClass}
                placeholder="+91..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Location</FieldLabel>
              <input
                type="text"
                className={inputBaseClass}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Availability</FieldLabel>
              <select
                className={inputBaseClass}
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
              >
                <option value="Available">Available</option>
                <option value="Part-time / Weekends">Part-time / Weekends</option>
                <option value="Busy">Busy</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <FieldLabel>Professional Headline</FieldLabel>
              <input
                type="text"
                className={inputBaseClass}
                placeholder="e.g. Full-Stack & Data Systems Engineer (React, Python, PostgreSQL)"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel>Education</FieldLabel>
              <input
                type="text"
                className={inputBaseClass}
                placeholder="e.g. B.Tech CSE / M.Tech Embedded Systems / Self-taught"
                value={education}
                onChange={(e) => setEducation(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel>Engineering Disciplines (Select all you practice)</FieldLabel>
              <MultiChipSelect
                options={ENGINEERING_DISCIPLINES}
                selected={disciplines as (typeof ENGINEERING_DISCIPLINES)[number][]}
                onChange={setDisciplines}
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel>Experience Summary</FieldLabel>
              <input
                type="text"
                className={inputBaseClass}
                placeholder="e.g. 3 years shipping inventory tools, APIs, and sensor telemetry"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel>Bio</FieldLabel>
              <textarea
                rows={3}
                className={textareaBaseClass}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
          </div>
        </Card>

        <Card className="space-y-3">
          <FieldLabel>Stage 3 — Technical Skills</FieldLabel>
          <MultiChipSelect
            options={COMMON_TECH_SKILLS}
            selected={selectedSkills as (typeof COMMON_TECH_SKILLS)[number][]}
            onChange={(next) => {
              const custom = selectedSkills.filter(
                (s) => !(COMMON_TECH_SKILLS as readonly string[]).includes(s)
              );
              setSelectedSkills([...next, ...custom]);
            }}
          />
          <div className="flex gap-2">
            <input
              type="text"
              className={inputBaseClass}
              placeholder="Add custom skill..."
              value={customSkill}
              onChange={(e) => setCustomSkill(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomSkill())}
            />
            <Button type="button" variant="secondary" onClick={addCustomSkill}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-sm font-bold">External Engineering Profiles</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <FieldLabel>GitHub URL</FieldLabel>
              <input
                type="url"
                className={inputBaseClass}
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>LinkedIn URL</FieldLabel>
              <input
                type="url"
                className={inputBaseClass}
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Portfolio Website</FieldLabel>
              <input
                type="url"
                className={inputBaseClass}
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="accent" disabled={saving}>
              <Save className="h-4 w-4" />
              Save All Profile Details
            </Button>
          </div>
        </Card>
      </form>

      {/* Stage 4: Structured Portfolio Projects */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">Stage 4 — Engineering Portfolio Projects ({portfolios.length})</h2>
        </div>

        {portfolios.length > 0 && (
          <div className="space-y-2.5">
            {portfolios.map((pt) => (
              <div
                key={pt.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-black/10 p-3 text-xs dark:border-white/10"
              >
                <div className="space-y-1">
                  <div className="font-bold text-sm">{pt.title}</div>
                  <p className="text-zinc-500 dark:text-[#9ca396]">{pt.description}</p>
                  {pt.outcomes && (
                    <div className="text-[11px] font-semibold text-[#CCF033] [.light_&]:text-emerald-700">
                      Outcome: {pt.outcomes}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {pt.technologies.map((t) => (
                      <Badge key={t} variant="neutral">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => void deleteSolverPortfolio(pt.id).then(refreshProfile)}
                >
                  <Trash2 className="h-4 w-4 text-[#EF4444]" />
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-2.5 rounded-2xl border border-dashed border-black/15 p-3.5 dark:border-white/15">
          <div className="text-xs font-bold">Add Verified Portfolio Project</div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              className={inputBaseClass}
              placeholder="Project title"
              value={projTitle}
              onChange={(e) => setProjTitle(e.target.value)}
            />
            <input
              type="url"
              className={inputBaseClass}
              placeholder="GitHub / Repo URL"
              value={projRepo}
              onChange={(e) => setProjRepo(e.target.value)}
            />
            <input
              type="text"
              className={inputBaseClass}
              placeholder="Technologies (comma separated: Python, FastAPI, SQL)"
              value={projTechs}
              onChange={(e) => setProjTechs(e.target.value)}
            />
            <input
              type="text"
              className={inputBaseClass}
              placeholder="Measured outcome (e.g. Cut daily reconciliation from 2h to 5m)"
              value={projOutcomes}
              onChange={(e) => setProjOutcomes(e.target.value)}
            />
          </div>
          <textarea
            rows={2}
            className={textareaBaseClass}
            placeholder="Describe architecture, constraints solved, and testing..."
            value={projDesc}
            onChange={(e) => setProjDesc(e.target.value)}
          />
          <Button
            type="button"
            size="sm"
            variant="mint"
            disabled={saving}
            onClick={() => void handleAddPortfolioProject()}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Portfolio Project
          </Button>
        </div>
      </Card>
    </div>
  );
}
