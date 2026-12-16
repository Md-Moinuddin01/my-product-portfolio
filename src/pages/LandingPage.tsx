import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  Eye,
  FileSearch,
  GitBranch,
  Globe2,
  Layers,
  Lock,
  MessageSquareWarning,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge, ConfidenceBadge } from '@/components/ui/StatusBadge';
import { CommitmentSphere } from '@/components/three/CommitmentSphere';
import { SequentialFeedback } from '@/components/ui/SequentialFeedback';

const BEFORE_AFTER_SCENARIOS = [
  {
    id: 'hinglish-drift',
    label: 'Hinglish Deadline Drift',
    messages: [
      { speaker: 'Priya', time: '09:15', text: 'Frontend mera hai, Friday tak ready kar dunga.', lang: 'Hinglish' },
      { speaker: 'Priya', time: '14:20 (+1d)', text: 'Actually Thursday ko basic version bhejunga.', lang: 'Hinglish' },
      { speaker: 'Priya', time: '11:10 (+2d)', text: 'Abhi complete nahi hua, Monday tak ho jayega.', lang: 'Hinglish' },
    ],
    summaryFail: 'Generic LLM Summary: "Priya is working on the frontend." (Misses split + two deadline shifts!)',
    structuredState: {
      code: 'CMT-102',
      task: 'Frontend & Basic Version Delivery',
      owner: 'Priya',
      deadline: 'Monday (shifted from Friday → Thursday → Monday)',
      status: 'modified',
      confidence: 0.87,
      timeline: [
        'Created: Explicit commitment (Friday) · "Frontend mera hai, Friday tak ready kar dunga."',
        'Deliverable Split: Phased basic version (Thursday) · "Actually Thursday ko basic version bhejunga."',
        'Deadline Modified: Unfinished update → Monday · "Abhi complete nahi hua, Monday tak ho jayega."',
      ],
    },
  },
  {
    id: 'ambiguous-cancel',
    label: 'Ambiguity & Cancellation',
    messages: [
      { speaker: 'Neha', time: '09:00', text: 'I will build the legacy XML importer script by Wednesday.', lang: 'English' },
      { speaker: 'Arjun', time: '16:30', text: 'Ye task cancel kar dete hain, customers moved to JSON.', lang: 'Hinglish' },
      { speaker: 'Rohan', time: '17:05', text: 'Main shayad next week kar paunga JSON validator.', lang: 'Hinglish' },
    ],
    summaryFail: 'Generic LLM Summary: "Team discussed XML and JSON tasks." (Treats tentative guess as firm promise!)',
    structuredState: {
      code: 'CMT-107 / CMT-108',
      task: 'Legacy XML Importer (Cancelled) + JSON Validator (Queued)',
      owner: 'Neha / Rohan (Pending Review)',
      deadline: 'Cancelled / Tentative Next Week',
      status: 'cancelled',
      confidence: 0.64,
      timeline: [
        'Explicit Cancel (CMT-107): "Ye task cancel kar dete hain" → Marked Cancelled (NOT expired).',
        'Uncertain Commitment (CMT-108): "Main shayad next week kar paunga" → Routed to Human Review Queue.',
      ],
    },
  },
];

export function LandingPage() {
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(0);
  const scenario = BEFORE_AFTER_SCENARIOS[activeScenarioIdx];

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F5F5] bg-grid-pattern">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#292929]/80 bg-[#080808]/85 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="PromiseTrace AI home">
            <Logo />
          </Link>

          <nav aria-label="Landing page navigation" className="hidden md:flex items-center gap-7 text-sm text-[#A1A1AA]">
            <a href="#product" className="hover:text-[#F5F5F5] transition-colors">Product</a>
            <a href="#features" className="hover:text-[#F5F5F5] transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-[#F5F5F5] transition-colors">How it works</a>
            <a href="#research" className="hover:text-[#F5F5F5] transition-colors">Research</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link to="/signup">
              <Button variant="primary" size="sm">
                Get started
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* 1. Hero Section */}
        <section id="product" className="relative overflow-hidden py-14 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="lg:col-span-6 space-y-6"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-[#FFD600]/30 bg-[#FFD600]/10 px-3.5 py-1 text-xs font-medium text-[#FFD600]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>English · Hindi · Hinglish Commitment Intelligence</span>
                </div>

                <h1 className="text-4xl font-extrabold tracking-tight text-[#F5F5F5] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                  Your conversations create commitments.{' '}
                  <span className="text-[#FFD600]">We make sure nothing gets lost.</span>
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-[#A1A1AA] sm:text-lg">
                  An intelligent multilingual NLP platform that extracts commitments, tracks changes, identifies
                  ambiguity, and turns informal team conversations into actionable intelligence.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link to="/analyze">
                    <Button size="lg" variant="primary">
                      Start analyzing
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Link>
                  <a href="#technology">
                    <Button size="lg" variant="outline">
                      Explore the technology
                    </Button>
                  </a>
                  <Link to="/dashboard">
                    <Button size="lg" variant="secondary">
                      Open Live Demo
                    </Button>
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-4 border-t border-[#292929] pt-6">
                  <div>
                    <p className="font-mono text-lg font-bold text-[#F5F5F5]">9 Acts</p>
                    <p className="text-xs text-[#A1A1AA]">Speech-act taxonomy</p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-bold text-[#FFD600]">EN / HI / HING</p>
                    <p className="text-xs text-[#A1A1AA]">Code-mixed NLP</p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-bold text-[#22C55E]">100%</p>
                    <p className="text-xs text-[#A1A1AA]">Evidence-linked ledger</p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.08 }}
                className="lg:col-span-6"
              >
                <CommitmentSphere />
              </motion.div>
            </div>
          </div>
        </section>

        {/* 2. The Problem */}
        <section className="border-t border-[#292929] bg-[#0B0B0B] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-widest text-[#FFD600]">01 · The Problem</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">
                Summaries forget what changed three messages later.
              </h2>
              <p className="mt-3 text-[#A1A1AA]">
                Real engineering and ops chats span English, Hindi, and Hinglish. Deadlines drift, deliverables split,
                and tentative replies get mistaken for firm promises.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                {
                  icon: MessageSquareWarning,
                  title: 'Silent Deadline & Scope Drift',
                  desc: '"I’ll ship Friday" turns into "Actually Thursday ko basic version bhejunga" — static summaries flatten the timeline.',
                },
                {
                  icon: Globe2,
                  title: 'Code-Mixed Hinglish & Hindi',
                  desc: 'Informal phrases like "kal tak kar dunga" or "ye task cancel kar dete hain" break English-only keyword parsers.',
                },
                {
                  icon: ShieldCheck,
                  title: 'False Certainty on Ambiguity',
                  desc: 'Tentative updates ("Main shayad next week kar paunga") must be flagged for review — never silently confirmed.',
                },
              ].map((item) => (
                <Card key={item.title} hover>
                  <item.icon className="h-6 w-6 text-[#FFD600]" aria-hidden="true" />
                  <h3 className="mt-4 text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm text-[#A1A1AA] leading-relaxed">{item.desc}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 3. How PromiseTrace AI Works */}
        <section id="how-it-works" className="border-t border-[#292929] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-widest text-[#FFD600]">02 · Pipeline</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">How PromiseTrace AI works</h2>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { step: '01', title: 'Preserve & Normalize', desc: 'Stores verbatim original text and builds a multilingual normalized view for EN/HI/Hinglish.' },
                { step: '02', title: 'Speech-Act & Entity NLP', desc: 'Classifies 9 speech acts and extracts owners, deadlines, deliverables, and anaphoric references.' },
                { step: '03', title: 'Semantic Linking & Drift', desc: 'Matches updates to prior commitments and records deadline shifts, splits, reassignments, or cancellations.' },
                { step: '04', title: 'Human-in-the-Loop Ledger', desc: 'Routes low-confidence or conflicting items to the Review Center and writes an auditable ledger.' },
              ].map((s) => (
                <Card key={s.step} className="relative overflow-hidden">
                  <span className="font-mono text-xs font-bold text-[#FFD600]">STEP {s.step}</span>
                  <h3 className="mt-2 text-base font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm text-[#A1A1AA]">{s.desc}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Core Features */}
        <section id="features" className="border-t border-[#292929] bg-[#0B0B0B] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-widest text-[#FFD600]">03 · Capabilities</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">Built for commitment lifecycle precision</h2>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { icon: Cpu, title: 'Conversation Analysis Lab', desc: 'Dual-panel workspace with CSV/JSON/TXT import, speech-act confidence, entity extraction, and candidate matching.' },
                { icon: GitBranch, title: 'Commitment Drift Engine', desc: 'Distinguishes changed deadlines, deliverable splits, expired deadlines, unconfirmed completions, and explicit cancellations.' },
                { icon: Layers, title: 'Searchable Commitment Ledger', desc: 'Filter by owner, project, language, confidence, and status with full chronological state transition timelines.' },
                { icon: Eye, title: 'Human Review Center', desc: 'Approve, reject, edit, merge duplicates, or split deliverables with full reviewer audit logs.' },
                { icon: TrendingUp, title: 'NLP Analytics & Insights', desc: 'Track commitment health, deadline drift trends, speech-act distributions, and multilingual breakdown.' },
                { icon: FileSearch, title: 'Evaluation & Ablation Suite', desc: 'Compare Baseline A, Baseline B, Proposed Model, and Ablations with confusion matrices and error analysis.' },
              ].map((f) => (
                <Card key={f.title} hover>
                  <f.icon className="h-5 w-5 text-[#FFD600]" aria-hidden="true" />
                  <h3 className="mt-3 text-base font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm text-[#A1A1AA]">{f.desc}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Interactive Before-and-After Demonstration */}
        <section className="border-t border-[#292929] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#FFD600]">04 · Interactive Example</p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight">Before vs. After PromiseTrace AI</h2>
              </div>
              <div className="flex gap-2">
                {BEFORE_AFTER_SCENARIOS.map((sc, idx) => (
                  <Button
                    key={sc.id}
                    size="sm"
                    variant={idx === activeScenarioIdx ? 'primary' : 'secondary'}
                    onClick={() => setActiveScenarioIdx(idx)}
                  >
                    {sc.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <Card>
                <p className="font-mono text-xs uppercase tracking-wider text-[#A1A1AA]">Raw Informal Thread (Original Preserved)</p>
                <div className="mt-4 space-y-3">
                  {scenario.messages.map((m, i) => (
                    <div key={i} className="rounded-xl border border-[#292929] bg-[#111111] p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#F5F5F5]">{m.speaker}</span>
                        <span className="font-mono text-[#A1A1AA]">{m.lang} · {m.time}</span>
                      </div>
                      <p className="mt-1.5 text-sm text-[#F5F5F5]">{m.text}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F5F5F5]">
                  {scenario.summaryFail}
                </div>
              </Card>

              <Card className="border-[#FFD600]/30">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-xs uppercase tracking-wider text-[#FFD600]">
                    Structured Commitment State · {scenario.structuredState.code}
                  </p>
                  <StatusBadge status={scenario.structuredState.status} />
                </div>

                <h3 className="mt-3 text-lg font-semibold">{scenario.structuredState.task}</h3>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-md border border-[#292929] bg-[#111111] px-2.5 py-1">
                    Owner: <strong>{scenario.structuredState.owner}</strong>
                  </span>
                  <span className="rounded-md border border-[#292929] bg-[#111111] px-2.5 py-1">
                    Deadline: <strong>{scenario.structuredState.deadline}</strong>
                  </span>
                  <ConfidenceBadge confidence={scenario.structuredState.confidence} />
                </div>

                <div className="mt-5 space-y-2.5 border-l-2 border-[#FFD600]/40 pl-4">
                  {scenario.structuredState.timeline.map((step, i) => (
                    <div key={i} className="rounded-lg border border-[#292929] bg-[#111111] p-3 text-xs text-[#F5F5F5]">
                      {step}
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* 6 & 7. Technology, Privacy & Explainability */}
        <section id="technology" className="border-t border-[#292929] bg-[#0B0B0B] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-6 lg:grid-cols-2">
            <Card>
              <div className="flex items-center gap-2 text-[#FFD600]">
                <Database className="h-5 w-5" aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-wider">05 · Architecture</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold">Decoupled NLP & Relational Audit Engine</h2>
              <p className="mt-3 text-sm text-[#A1A1AA] leading-relaxed">
                PromiseTrace separates the React + TypeScript intelligence workspace from the FastAPI Python NLP
                microservice (`scikit-learn` TF-IDF + LogisticRegression, cosine matching, multilingual normalization) and a
                14-table Row-Level-Secured PostgreSQL schema.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[#F5F5F5]">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#22C55E]" /> Immutable `commitment_events` audit ledger</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#22C55E]" /> Workspace-scoped RLS authorization</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#22C55E]" /> Visibly labelled fallback demo mode when offline</li>
              </ul>
            </Card>

            <Card>
              <div className="flex items-center gap-2 text-[#FFD600]">
                <Lock className="h-5 w-5" aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-wider">06 · Privacy & Explainability</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold">Zero Silent Overwrites. Evidence Always Visible.</h2>
              <p className="mt-3 text-sm text-[#A1A1AA] leading-relaxed">
                Original English, Hindi, and Hinglish messages are stored verbatim and never overwritten by normalized text.
                Similarity scores are presented strictly as lexical/entity matching evidence — never misrepresented as
                probability of correctness.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[#F5F5F5]">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#22C55E]" /> Dual original + normalized transcript storage</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#22C55E]" /> Uncertain predictions gated by Human Review</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#22C55E]" /> Zero secret keys exposed in frontend bundles</li>
              </ul>
            </Card>
          </div>
        </section>

        {/* 8. Research & Evaluation */}
        <section id="research" className="border-t border-[#292929] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#FFD600]">07 · Research & Evaluation</p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight">Rigorous Baselines & Honest Ablations</h2>
                <p className="mt-2 max-w-2xl text-sm text-[#A1A1AA]">
                  Compare Baseline A (TF-IDF + Logistic Regression), Baseline B (Cosine Similarity), Proposed Model,
                  and Ablation studies. Metrics are only shown after an evaluation run executes — never fabricated.
                </p>
              </div>
              <Link to="/experiments">
                <Button variant="outline">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                  Open Evaluation Center
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* 8b. Sequential One-by-One Community & Product Feedback */}
        <section className="border-t border-[#292929] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#FFD600]">08 · Feedback</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">Community & Builder Feedback</h2>
              <p className="mt-2 text-sm text-[#A1A1AA]">
                Reviewed one comment at a time — synced directly with Supabase and GitHub Issues.
              </p>
            </div>
            <SequentialFeedback />
          </div>
        </section>

        {/* 9. CTA Section */}
        <section className="border-t border-[#292929] bg-[#0B0B0B] py-16">
          <div className="mx-auto max-w-4xl px-4 text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">
              Turn informal chats into <span className="text-[#FFD600]">verifiable commitments</span>.
            </h2>
            <p className="mt-3 text-[#A1A1AA]">
              Explore the pre-seeded PromiseTrace Demo Workspace or paste your own English, Hindi, and Hinglish threads.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/analyze">
                <Button size="lg" variant="primary">Launch Analysis Lab</Button>
              </Link>
              <Link to="/signup">
                <Button size="lg" variant="secondary">Create Workspace</Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Footer */}
      <footer className="border-t border-[#292929] py-10 text-sm text-[#A1A1AA]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <Logo />
          <p className="text-xs text-[#71717A]">
            Every conversation has a commitment. Track what changes. · PromiseTrace AI
          </p>
          <div className="flex gap-5 text-xs">
            <Link to="/dashboard" className="hover:text-[#F5F5F5]">Dashboard</Link>
            <Link to="/analyze" className="hover:text-[#F5F5F5]">Analysis Lab</Link>
            <Link to="/commitments" className="hover:text-[#F5F5F5]">Ledger</Link>
            <Link to="/experiments" className="hover:text-[#F5F5F5]">Experiments</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
