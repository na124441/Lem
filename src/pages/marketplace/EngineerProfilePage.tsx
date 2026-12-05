import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { saveEngineerProfile } from '@/services/marketplaceService';
import {
  COMMON_TECH_SKILLS,
  MARKETPLACE_CATEGORIES,
  type PortfolioLink,
} from '@/types/marketplace';
import {
  Button,
  Card,
  FieldLabel,
  MultiChipSelect,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';

export function EngineerProfilePage() {
  const { profile, engineer, skills, refreshProfile } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [location, setLocation] = useState('');
  const [bio, setBio] = useState('');
  const [headline, setHeadline] = useState('');
  const [discipline, setDiscipline] = useState('Web Development');
  const [experience, setExperience] = useState('');
  const [availability, setAvailability] = useState('Available');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState('');
  const [portfolioLinks, setPortfolioLinks] = useState<PortfolioLink[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name);
    setLocation(profile.location ?? '');
    setBio(profile.bio ?? '');
    setHeadline(engineer?.headline ?? '');
    setDiscipline(engineer?.discipline ?? 'Web Development');
    setExperience(engineer?.experience ?? '');
    setAvailability(engineer?.availability ?? 'Available');
    setGithubUrl(engineer?.github_url ?? '');
    setLinkedinUrl(engineer?.linkedin_url ?? '');
    setWebsiteUrl(engineer?.website_url ?? '');
    setSelectedSkills(skills.map((s) => s.skill_name));
    setPortfolioLinks(engineer?.portfolio_links ?? []);
  }, [profile, engineer, skills]);

  if (!profile) return null;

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
        { display_name: displayName, location, bio },
        {
          headline,
          discipline,
          experience,
          availability,
          github_url: githubUrl || null,
          linkedin_url: linkedinUrl || null,
          website_url: websiteUrl || null,
          portfolio_links: portfolioLinks,
        },
        selectedSkills
      );
      await refreshProfile();
      setSavedMsg('Profile saved to database.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Engineer Profile & Portfolio</h1>
          <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
            Visible to local businesses reviewing proposals.
          </p>
        </div>
        <Button type="submit" variant="accent" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Profile'}
        </Button>
      </div>

      {savedMsg && (
        <div className="rounded-2xl bg-[#CBE6D4] px-4 py-2.5 text-xs font-bold text-[#111310]">
          {savedMsg}
        </div>
      )}

      <Card className="space-y-4">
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
            <FieldLabel>Location</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Professional Headline</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="e.g. Full-Stack & Automation Engineer (React, Python, Supabase)"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Primary Discipline</FieldLabel>
            <select
              className={inputBaseClass}
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value)}
            >
              {MARKETPLACE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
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
            <FieldLabel>Experience Summary</FieldLabel>
            <input
              type="text"
              className={inputBaseClass}
              placeholder="e.g. 2 years building internal tools and automation scripts"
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
        <FieldLabel>Technical Skills</FieldLabel>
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
        <h2 className="text-sm font-bold">Links & Portfolio Projects</h2>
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
            <FieldLabel>Personal Website</FieldLabel>
            <input
              type="url"
              className={inputBaseClass}
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Portfolio Projects</span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                setPortfolioLinks([...portfolioLinks, { title: '', url: '' }])
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add Project
            </Button>
          </div>
          {portfolioLinks.map((item, idx) => (
            <div key={idx} className="flex flex-wrap gap-2">
              <input
                type="text"
                className={`${inputBaseClass} flex-1`}
                placeholder="Project title"
                value={item.title}
                onChange={(e) => {
                  const next = [...portfolioLinks];
                  next[idx] = { ...next[idx], title: e.target.value };
                  setPortfolioLinks(next);
                }}
              />
              <input
                type="url"
                className={`${inputBaseClass} flex-1`}
                placeholder="https://..."
                value={item.url}
                onChange={(e) => {
                  const next = [...portfolioLinks];
                  next[idx] = { ...next[idx], url: e.target.value };
                  setPortfolioLinks(next);
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  setPortfolioLinks(portfolioLinks.filter((_, i) => i !== idx))
                }
              >
                <Trash2 className="h-4 w-4 text-[#EF4444]" />
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </form>
  );
}
