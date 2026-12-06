import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  FileText,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { submitContactInquiry } from '@/services/ecosystemService';
import { ENGINEERING_DISCIPLINES } from '@/types/marketplace';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  inputBaseClass,
  textareaBaseClass,
} from '@/components/ui/Primitives';

const DISCIPLINE_DETAILS: Record<
  (typeof ENGINEERING_DISCIPLINES)[number],
  { focus: string; examples: string }
> = {
  'Software Engineering': {
    focus: 'Full-stack portals, operational web apps, APIs, and workflow tools.',
    examples: 'Order queues, billing portals, internal dashboards, customer booking.',
  },
  'AI / ML': {
    focus: 'Applied OCR, document extraction, forecasting, and classification pipelines.',
    examples: 'Invoice OCR with human verification, demand estimation, triage bots.',
  },
  'Data Engineering': {
    focus: 'Spreadsheet reconciliation, Tally/ERP ETL, reporting, and clean schemas.',
    examples: 'Multi-sheet Excel consolidation, discrepancy alerts, automated daily reports.',
  },
  'Embedded Systems': {
    focus: 'Microcontroller firmware, sensor logging, serial interfaces, and offline nodes.',
    examples: 'Cold-chain monitoring, meter telemetry, local shop counter hardware.',
  },
  Electronics: {
    focus: 'Circuit design, power protection, instrumentation, and PCB verification.',
    examples: 'Voltage surge protection, custom sensor boards, signal conditioning.',
  },
  'Mechanical Engineering': {
    focus: 'CAD assemblies, shop fixtures/jigs, DFM specs, and thermal/structural sizing.',
    examples: 'Custom packaging jigs, workshop brackets, enclosure fabrication packages.',
  },
  Robotics: {
    focus: 'Actuation, ROS2 integration, vision-guided handling, and safety interlocks.',
    examples: 'Sorting rigs, automated inspection stations, controlled movement arms.',
  },
  'Cloud and DevOps': {
    focus: 'Containerized deploys, automated backups, monitoring, and rollback safety.',
    examples: 'Postgres backup drills, zero-downtime staging, TLS/domain hardening.',
  },
  Cybersecurity: {
    focus: 'Access control reviews, RLS auditing, secret hygiene, and vulnerability fixes.',
    examples: 'Tenant data isolation, auth hardening, compliance readiness checks.',
  },
  'UI/UX': {
    focus: 'Operator-friendly interfaces, mobile-first forms, and error-proof workflows.',
    examples: 'Counter staff POS simplification, multilingual input flows, dashboards.',
  },
};

export function CategoriesPage() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6 pb-10">
      <Card tone="white" className="space-y-3">
        <Badge variant="lime">10 Engineering Disciplines</Badge>
        <h1 className="text-2xl font-bold text-[#111310]">
          Engineering Categories Supported on LEM
        </h1>
        <p className="max-w-2xl text-sm text-zinc-600">
          Every problem is routed to the right engineering discipline—from web software and
          data pipelines to embedded firmware, electronics, mechanical CAD, and robotics.
          Qualifications are category-specific.
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {ENGINEERING_DISCIPLINES.map((disc, idx) => {
          const info = DISCIPLINE_DETAILS[disc];
          return (
            <Card key={disc} className="flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-base font-bold">
                    <Wrench className="h-4 w-4 text-[#CCF033]" />
                    {disc}
                  </span>
                  <Badge variant={idx % 2 === 0 ? 'mint' : 'lime'}>SkillGate Track</Badge>
                </div>
                <p className="text-xs leading-relaxed text-zinc-600 dark:text-[#9ca396]">
                  {info.focus}
                </p>
                <div className="rounded-xl bg-black/[0.04] px-3 py-2 text-[11px] dark:bg-white/[0.04]">
                  <strong>Typical Real-World Gigs:</strong> {info.examples}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() => navigate(`/gigs?domain=${encodeURIComponent(disc)}`)}
                >
                  Browse Gigs
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate('/skillgate')}
                >
                  View Qualification
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function SkillGateOverviewPage() {
  const navigate = useNavigate();
  const { authUser, profile } = useAuth();

  const rubric = [
    { label: 'Fundamentals', weight: '15%', detail: 'Core domain principles, safety, and constraints.' },
    { label: 'Problem-Solving', weight: '25%', detail: 'Debugging, architecture choices, and edge cases.' },
    { label: 'Practical Implementation', weight: '35%', detail: 'Real repository/artifact built against defined tests.' },
    { label: 'Code & Artifact Quality', weight: '15%', detail: 'Maintainability, schema hygiene, and security.' },
    { label: 'Documentation', weight: '10%', detail: 'Setup instructions, assumptions, and test report.' },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <Card tone="white" className="space-y-3">
        <Badge variant="lime">LEM SkillGate</Badge>
        <h1 className="text-2xl font-bold text-[#111310]">
          Category-Specific Engineering Qualification
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600">
          SkillGate verifies practical engineering capability before solvers take on scoped
          gigs. Assessments test real operational problem-solving—not generic LeetCode tricks—and
          certifications never cross categories automatically.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            variant="accent"
            onClick={() =>
              navigate(
                authUser && profile?.role === 'engineer'
                  ? '/engineer/skillgate'
                  : '/join?role=engineer'
              )
            }
          >
            {authUser && profile?.role === 'engineer'
              ? 'Open SkillGate Portal'
              : 'Register as Solver'}
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button variant="secondary" onClick={() => navigate('/categories')}>
            Explore Categories
          </Button>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            level: 'LEM Verified',
            tone: 'mint' as const,
            desc: 'Passed baseline category knowledge + practical evaluation for scoped standard gigs.',
          },
          {
            level: 'LEM Advanced',
            tone: 'lime' as const,
            desc: 'Demonstrated strong practical implementation, testing rigor, and system design.',
          },
          {
            level: 'LEM Expert',
            tone: 'surface' as const,
            desc: 'Verified through substantial engineering deliverables and senior LEM technical review.',
          },
        ].map((tier) => (
          <Card key={tier.level} tone={tier.tone} className="space-y-2">
            <div className="flex items-center gap-2 font-bold">
              <Award className="h-4 w-4" />
              {tier.level}
            </div>
            <p className="text-xs leading-relaxed opacity-85">{tier.desc}</p>
          </Card>
        ))}
      </div>

      <Card className="space-y-4">
        <h2 className="text-base font-bold">Evaluation Rubric & Safeguards</h2>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {rubric.map((r) => (
            <div
              key={r.label}
              className="flex items-start justify-between gap-3 rounded-2xl border border-black/10 p-3 text-xs dark:border-white/10"
            >
              <div>
                <div className="font-bold">{r.label}</div>
                <div className="mt-0.5 text-zinc-500 dark:text-[#9ca396]">{r.detail}</div>
              </div>
              <Badge variant="lime">{r.weight}</Badge>
            </div>
          ))}
        </div>

        <div className="grid gap-2 text-xs text-zinc-500 dark:text-[#9ca396] sm:grid-cols-2 pt-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#CCF033]" />
            Timed randomized question banks with hidden server-side answer keys
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#CBE6D4]" />
            GitHub repository & artifact submission with reviewer feedback
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FACC15]" />
            Retakes allowed after cooldown; certifications expire for reassessment
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#CCF033]" />
            Strict category isolation (Python never certifies Embedded Systems)
          </div>
        </div>
      </Card>
    </div>
  );
}

export function SubmitProblemLandingPage() {
  const navigate = useNavigate();
  const { authUser, profile } = useAuth();

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <Card tone="white" className="space-y-4">
        <Badge variant="mint">For Businesses, Organizations & Individuals</Badge>
        <h1 className="text-2xl font-bold text-[#111310] sm:text-3xl">
          “I have an engineering problem, but I don&apos;t know how to solve it.”
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600">
          You don&apos;t need to write software specifications, pick databases, or compare bids
          blindly. Describe what is slowing down your team in ordinary language—LEM validates the
          problem, engineers the requirements, clarifies missing details, and matches qualified
          solvers.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="accent"
            size="lg"
            onClick={() =>
              navigate(
                authUser && profile?.role === 'business'
                  ? '/business/submit-problem'
                  : '/join?role=business'
              )
            }
          >
            {authUser && profile?.role === 'business'
              ? 'Open Problem Submission Wizard'
              : 'Submit Your Problem'}
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button variant="secondary" size="lg" onClick={() => navigate('/how-it-works')}>
            See How LEM Works
          </Button>
        </div>
      </Card>

      {/* Illustrative Raw Problem -> Generated Gig Example */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">
            How LEM Problem Intelligence Engine (PIE) Converts Your Input
          </h2>
          <Badge variant="warning">Illustrative Example</Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-2xl border border-black/10 p-4 text-xs dark:border-white/10">
            <div className="font-bold text-[#CBE6D4] [.light_&]:text-teal-700">
              1. What You Write (Plain Language)
            </div>
            <p className="italic text-zinc-600 dark:text-zinc-300">
              “I operate a small manufacturing unit. Our employees manually track stock in
              Excel, and sometimes inventory records don&apos;t match actual stock. Generating
              daily reports takes hours.”
            </p>
            <div className="pt-1 text-[11px] text-zinc-500">
              No architecture jargon required. Sensitive phone numbers & internal notes stay
              private.
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-[#CCF033]/35 bg-[#CCF033]/10 p-4 text-xs">
            <div className="font-bold">2. Generated Draft Spec (Before Your Approval)</div>
            <div className="font-bold text-sm">
              Build an Inventory Tracking &amp; Reconciliation System
            </div>
            <ul className="list-disc pl-4 space-y-1 text-zinc-600 dark:text-zinc-200">
              <li>Confirmed: Stock-in/stock-out tracking &amp; discrepancy report</li>
              <li>Confirmed: Exportable daily production/stock summary</li>
              <li>Clarification questions generated (e.g. barcode scanners? offline use?)</li>
              <li>Acceptance criteria &amp; milestone schedule approved by you before publish</li>
            </ul>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: Lock,
            title: 'Private by Default',
            desc: 'Submitted problems and BTNA records never become public automatically.',
          },
          {
            icon: ClipboardCheck,
            title: 'Joint Quality Control',
            desc: 'LEM validates requirements, reviews proposals, and verifies deliverables.',
          },
          {
            icon: Layers,
            title: 'Milestone Contracts',
            desc: 'Structured ContractFlow splits work into verifiable stages before start.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="space-y-2">
              <Icon className="h-5 w-5 text-[#CCF033]" />
              <div className="text-sm font-bold">{item.title}</div>
              <p className="text-xs text-zinc-500 dark:text-[#9ca396]">{item.desc}</p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function BecomeSolverPage() {
  const navigate = useNavigate();
  const { authUser, profile } = useAuth();

  const stages = [
    '1. Identity & Profile (name, verified email/phone, GitHub, LinkedIn, education)',
    '2. Engineering Disciplines (select from 10 software & hardware tracks)',
    '3. Portfolio Evidence (real shipped projects, repositories, measurable outcomes)',
    '4. SkillGate Qualification (timed fundamentals + practical engineering task)',
    '5. Category Certification (LEM Verified / Advanced / Expert — skill-specific)',
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <Card tone="white" className="space-y-4">
        <Badge variant="lime">For Engineers & Technical Builders</Badge>
        <h1 className="text-2xl font-bold text-[#111310] sm:text-3xl">
          Solve Real Operational Problems. Build Verified Engineering Reputation.
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600">
          LEM replaces noisy race-to-the-bottom bidding with scoped engineering specifications,
          SkillGate category verification, structured technical proposals, and milestone-backed
          ContractFlow execution.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="accent"
            size="lg"
            onClick={() =>
              navigate(
                authUser && profile?.role === 'engineer'
                  ? '/engineer/dashboard'
                  : '/join?role=engineer'
              )
            }
          >
            {authUser && profile?.role === 'engineer'
              ? 'Go to Solver Portal'
              : 'Join as a Solver'}
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button variant="secondary" size="lg" onClick={() => navigate('/gigs')}>
            Explore Open Gigs
          </Button>
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center gap-2 text-base font-bold">
          <Cpu className="h-5 w-5 text-[#CCF033]" />
          5-Stage Solver Qualification Journey
        </div>
        <div className="space-y-2.5">
          {stages.map((st) => (
            <div
              key={st}
              className="flex items-center gap-3 rounded-2xl border border-black/10 p-3 text-xs font-semibold dark:border-white/10"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#CCF033]" />
              <span>{st}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card tone="mint" className="flex flex-wrap items-center justify-between gap-4 text-[#111310]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-bold">
            <FileText className="h-4 w-4" />
            Structured Proposals, Not One-Line Bids
          </div>
          <p className="text-xs opacity-85">
            Pitch your problem understanding, architecture stack, implementation plan, risks,
            and transparent cost & timeline.
          </p>
        </div>
        <Button size="sm" variant="primary" onClick={() => navigate('/skillgate')}>
          Learn About SkillGate
        </Button>
      </Card>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [roleInterest, setRoleInterest] = useState('Problem Pitcher');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await submitContactInquiry({
        name,
        email,
        organization,
        role_interest: roleInterest,
        subject,
        message,
      });
      setSent(true);
      setName('');
      setEmail('');
      setOrganization('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send inquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-10">
      <Card tone="white" className="space-y-2">
        <Badge variant="mint">Contact LEM</Badge>
        <h1 className="text-2xl font-bold text-[#111310]">Get in Touch with the LEM Team</h1>
        <p className="text-xs text-zinc-600">
          Questions about BTNA field assessments, enterprise problem intake, SkillGate
          qualifications, or technical partnerships? Send an inquiry directly to our review team.
        </p>
      </Card>

      <Card>
        {sent ? (
          <div className="space-y-3 py-8 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-[#CCF033]" />
            <h2 className="text-base font-bold">Inquiry Recorded</h2>
            <p className="text-xs text-zinc-500 dark:text-[#9ca396]">
              Thank you. Your inquiry has been logged for review by the LEM team.
            </p>
            <Button size="sm" variant="secondary" onClick={() => setSent(false)}>
              Send Another Message
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel required>Your Name</FieldLabel>
                <input
                  type="text"
                  required
                  className={inputBaseClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel required>Email Address</FieldLabel>
                <input
                  type="email"
                  required
                  className={inputBaseClass}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Organization / Unit</FieldLabel>
                <input
                  type="text"
                  className={inputBaseClass}
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>I am reaching out as</FieldLabel>
                <select
                  className={inputBaseClass}
                  value={roleInterest}
                  onChange={(e) => setRoleInterest(e.target.value)}
                >
                  <option value="Problem Pitcher">Problem Pitcher (Business / Individual)</option>
                  <option value="Solver">Engineering Solver</option>
                  <option value="BTNA Partner">BTNA Field Research Partner</option>
                  <option value="General">General Inquiry</option>
                </select>
              </div>
            </div>

            <div>
              <FieldLabel required>Subject</FieldLabel>
              <input
                type="text"
                required
                className={inputBaseClass}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel required>Message</FieldLabel>
              <textarea
                required
                rows={4}
                className={textareaBaseClass}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            {errorMsg && <p className="text-xs font-bold text-[#EF4444]">{errorMsg}</p>}

            <Button type="submit" variant="accent" disabled={submitting}>
              <Mail className="h-4 w-4" />
              {submitting ? 'Sending...' : 'Send Inquiry'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
