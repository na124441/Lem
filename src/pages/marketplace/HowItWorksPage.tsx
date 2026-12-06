import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';

export function HowItWorksPage({ mode = 'how' }: { mode?: 'how' | 'about' }) {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <Card tone="white" className="space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#CBE6D4] px-3 py-1 text-xs font-bold text-[#111310]">
          <Sparkles className="h-3.5 w-3.5" />
          {mode === 'about' ? 'About LEM' : 'How LEM Works'}
        </div>
        <h1 className="text-2xl font-bold text-[#111310]">
          {mode === 'about'
            ? 'Local Engineering Marketplace (LEM) — Managed Problem-Solving Ecosystem'
            : 'From Plain-Language Problem to Verified Engineering Delivery'}
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600">
          LEM is not an open unmoderated bidding board. It acts as the technical intermediary
          between <strong>Problem Pitchers</strong> (businesses, organizations, and individuals)
          and <strong>Solvers</strong> (SkillGate-qualified engineers).
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="space-y-2">
          <div className="text-xs font-bold text-[#CCF033]">1 · Problem Pitchers &amp; BTNA</div>
          <h2 className="text-base font-bold">Plain-Language Intake</h2>
          <p className="text-xs leading-relaxed text-zinc-500 dark:text-[#9ca396]">
            Businesses describe operational difficulties directly—or LEM field surveyors capture
            them in the private BTNA Studio. Raw research data stays strictly confidential.
          </p>
        </Card>
        <Card className="space-y-2">
          <div className="text-xs font-bold text-[#CBE6D4]">2 · LEM Intelligence &amp; SkillGate</div>
          <h2 className="text-base font-bold">PIE + Qualification Gate</h2>
          <p className="text-xs leading-relaxed text-zinc-500 dark:text-[#9ca396]">
            The Problem Intelligence Engine (PIE) builds a structured spec separating confirmed
            vs. inferred requirements and clarification questions. Solvers qualify category-by-category
            through SkillGate.
          </p>
        </Card>
        <Card className="space-y-2">
          <div className="text-xs font-bold text-[#FACC15]">3 · ContractFlow &amp; QA</div>
          <h2 className="text-base font-bold">Milestone Execution &amp; Reputation</h2>
          <p className="text-xs leading-relaxed text-zinc-500 dark:text-[#9ca396]">
            Joint selection creates a milestone-based contract and dedicated Project Workspace.
            Deliverables undergo Pitcher + LEM quality verification before acceptance and
            two-sided reputation scoring.
          </p>
        </Card>
      </div>

      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 text-xs">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#CCF033]" />
          <div>
            <div className="font-bold text-sm">Ready to start?</div>
            <div className="text-zinc-500 dark:text-[#9ca396]">
              Submit an operational problem, qualify via SkillGate, or explore open gigs.
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="accent" onClick={() => navigate('/submit-problem')}>
            Submit a Problem
          </Button>
          <Button size="sm" variant="mint" onClick={() => navigate('/become-solver')}>
            Become a Solver
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/gigs')}>
            Explore Gigs
          </Button>
        </div>
      </Card>
    </div>
  );
}
