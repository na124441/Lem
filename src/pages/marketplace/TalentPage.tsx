import { useEffect, useState } from 'react';
import { Award, ExternalLink, MapPin, Search, User } from 'lucide-react';
import { fetchEngineeringTalent } from '@/services/marketplaceService';
import type { EngineerDirectoryEntry } from '@/types/marketplace';
import { Badge, Card, inputBaseClass } from '@/components/ui/Primitives';

export function TalentPage() {
  const [search, setSearch] = useState('');
  const [talent, setTalent] = useState<EngineerDirectoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchEngineeringTalent(search).then((res) => {
      if (active) {
        setTalent(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [search]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Engineering Talent</h1>
        <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
          Local developers, AI/ML practitioners, and automation engineers across Greater
          Noida & Noida.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400" />
        <input
          type="search"
          className={`${inputBaseClass} pl-10`}
          placeholder="Search by skill, discipline, or name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <Card className="py-12 text-center text-sm text-zinc-500">
          Loading engineer profiles...
        </Card>
      ) : talent.length === 0 ? (
        <Card className="py-12 text-center text-sm text-zinc-500">
          No matching engineer profiles registered yet.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {talent.map(({ profile, engineer, skills, certifications }) => (
            <Card key={profile.id} className="flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#CBE6D4] text-[#111310]">
                    <User className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold">{profile.display_name}</div>
                    <div className="truncate text-xs text-zinc-500 dark:text-[#9ca396]">
                      {engineer.headline || engineer.discipline || 'Engineering Solver'}
                    </div>
                  </div>
                </div>

                {certifications && certifications.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {certifications.map((cert) => (
                      <Badge key={cert.id} variant="lime">
                        <Award className="h-3 w-3" />
                        {cert.category_name} · {cert.level}
                      </Badge>
                    ))}
                  </div>
                )}

                {profile.location && (
                  <div className="flex items-center gap-1 text-xs text-zinc-500 dark:text-[#9ca396]">
                    <MapPin className="h-3.5 w-3.5" />
                    {profile.location}
                    {engineer.availability && ` · ${engineer.availability}`}
                  </div>
                )}

                {profile.bio && (
                  <p className="line-clamp-3 text-xs leading-relaxed text-zinc-600 dark:text-[#9ca396]">
                    {profile.bio}
                  </p>
                )}

                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {skills.slice(0, 6).map((s) => (
                      <Badge key={s.id} variant="mint">
                        {s.skill_name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 border-t border-black/8 pt-3 text-xs font-bold dark:border-white/8">
                {engineer.github_url && (
                  <a
                    href={engineer.github_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#CCF033] [.light_&]:text-blue-600 hover:underline"
                  >
                    GitHub <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {engineer.linkedin_url && (
                  <a
                    href={engineer.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#CBE6D4] [.light_&]:text-teal-700 hover:underline"
                  >
                    LinkedIn <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {engineer.website_url && (
                  <a
                    href={engineer.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    Portfolio <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
