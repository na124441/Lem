import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  MapPin,
} from 'lucide-react';
import { formatDateShort } from '@/lib/utils';
import type { MarketplaceGig } from '@/types/marketplace';
import { Badge, Button, Card } from '@/components/ui/Primitives';

export function GigCard({
  gig,
  isBookmarked,
  onToggleBookmark,
}: {
  gig: MarketplaceGig;
  isBookmarked?: boolean;
  onToggleBookmark?: (gigId: string) => void;
}) {
  const navigate = useNavigate();

  const budgetLabel =
    gig.budget_min || gig.budget_max
      ? `₹${(gig.budget_min ?? gig.budget_max ?? 0).toLocaleString('en-IN')}${
          gig.budget_max && gig.budget_min && gig.budget_max !== gig.budget_min
            ? ` – ₹${gig.budget_max.toLocaleString('en-IN')}`
            : ''
        }`
      : gig.budget_type || 'To be discussed';

  return (
    <Card className="flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {gig.technical_domain && <Badge variant="lime">{gig.technical_domain}</Badge>}
            <Badge variant="mint">{gig.business_industry}</Badge>
            {gig.business_verification_status === 'Verified' && (
              <Badge variant="emerald">
                <CheckCircle2 className="h-3 w-3" />
                Verified Business
              </Badge>
            )}
          </div>

          {onToggleBookmark && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(gig.id);
              }}
              aria-label="Bookmark gig"
              className="rounded-full p-1.5 text-zinc-400 hover:bg-black/5 hover:text-[#CCF033] dark:hover:bg-white/10"
            >
              <Bookmark
                className={`h-4 w-4 ${isBookmarked ? 'fill-[#CCF033] text-[#CCF033]' : ''}`}
              />
            </button>
          )}
        </div>

        <div>
          <h3
            onClick={() => navigate(`/gigs/${gig.id}`)}
            className="cursor-pointer text-base font-bold leading-snug hover:text-[#CCF033] [.light_&]:hover:text-blue-700"
          >
            {gig.published_title}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-[#9ca396]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {gig.locality}, {gig.city}
            </span>
            <span>·</span>
            <span>{gig.work_mode}</span>
            {gig.published_at && (
              <>
                <span>·</span>
                <span>{formatDateShort(gig.published_at)}</span>
              </>
            )}
          </div>
        </div>

        <p className="line-clamp-3 text-[13px] leading-relaxed text-zinc-600 dark:text-[#9ca396]">
          {gig.published_description}
        </p>

        {gig.required_skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {gig.required_skills.slice(0, 5).map((skill) => (
              <span
                key={skill}
                className="rounded-full border border-black/10 bg-black/5 px-2.5 py-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-white/8 dark:text-zinc-200"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/8 pt-3 dark:border-white/8">
        <div className="space-y-0.5 text-xs">
          <div className="font-bold tabular-nums text-zinc-900 dark:text-[#CCF033]">
            {budgetLabel}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-[#9ca396]">
            {gig.complexity && <span>Complexity: {gig.complexity}</span>}
            {gig.estimated_duration && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {gig.estimated_duration}
              </span>
            )}
          </div>
        </div>

        <Button size="sm" variant="accent" onClick={() => navigate(`/gigs/${gig.id}`)}>
          View & Apply
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </Card>
  );
}
