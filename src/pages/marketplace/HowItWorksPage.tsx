import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';

export function HowItWorksPage({ mode = 'how' }: { mode?: 'how' | 'about' }) {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card tone="white" className="space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#CBE6D4] px-3 py-1 text-xs font-bold text-[#111310]">
          <Sparkles className="h-3.5 w-3.5" />
          {mode === 'about' ? 'About LEM' : 'How LEM Works'}
        </div>
        <h1 className="text-2xl font-bold text-[#111310]">
          {mode === 'about'
            ? 'Local Engineering Marketplace (LEM)'
            : 'From Real Field Discovery to Working Engineering Solutions'}
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600">
          LEM connects real operational bottlenecks discovered through Business Technical Needs
          Assessments (BTNA) across Greater Noida and Noida with local engineers who build
          practical software, AI/ML, automation, and web solutions.
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="space-y-2">
          <div className="text-xs font-bold text-[#CCF033]">Layer 1</div>
          <h2 className="text-base font-bold">BTNA Field Discovery</h2>
          <p className="text-xs leading-relaxed text-zinc-500 dark:text-[#9ca396]">
            Businesses are interviewed on-site to document manual bottlenecks, error rates,
            current tools, and technical feasibility.
          </p>
        </Card>
        <Card className="space-y-2">
          <div className="text-xs font-bold text-[#CBE6D4]">Layer 2</div>
          <h2 className="text-base font-bold">Sanitized Validation</h2>
          <p className="text-xs leading-relaxed text-zinc-500 dark:text-[#9ca396]">
            Surveyed problems remain private until reviewed, sanitized of personal contacts
            and internal notes, and explicitly approved for publication.
          </p>
        </Card>
        <Card className="space-y-2">
          <div className="text-xs font-bold text-[#FACC15]">Layer 3</div>
          <h2 className="text-base font-bold">Marketplace Execution</h2>
          <p className="text-xs leading-relaxed text-zinc-500 dark:text-[#9ca396]">
            Engineers submit structured proposals. Businesses shortlist, accept, collaborate
            via project milestones, and review delivered solutions.
          </p>
        </Card>
      </div>

      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 text-xs">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#CCF033]" />
          <div>
            <div className="font-bold text-sm">Ready to participate?</div>
            <div className="text-zinc-500 dark:text-[#9ca396]">
              Explore live published gigs or join as an engineer or local business.
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="accent" onClick={() => navigate('/gigs')}>
            Explore Gigs
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/join')}>
            Join LEM
          </Button>
        </div>
      </Card>
    </div>
  );
}
