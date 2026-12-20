import { Boxes, CircleCheck, FileCheck2, GitBranch, Layers3, MessageSquareText, ScanLine, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { SiteFooter, SiteHeader } from './site-shell';
import { ButtonLink, Container, SectionHeading } from './ui';
import { SampleAnalysis } from './sample-analysis';
import { FAQS } from './landing-content';

const opportunities = [
  { icon: ScanLine, title: 'The right model for the job.', label: 'Model right-sizing', body: 'Compare alternatives against your task’s quality floor. When the evidence is missing, the model stays put.' },
  { icon: Layers3, title: 'Stop paying to repeat yourself.', label: 'Prompt caching', body: 'Explore repeated-prefix savings with actual read and write rates, minimums and an explicit hit-rate assumption.' },
  { icon: Boxes, title: 'Let the non-urgent work wait.', label: 'Batch processing', body: 'Use asynchronous pricing for eligible requests. Keep synchronous traffic and incompatible discounts separate.' },
  { icon: GitBranch, title: 'Keep the hard work on the right model.', label: 'Intelligent routing', body: 'Compare a justified small-model / existing-model split for validated, fixed-schema classification tasks.' },
] as const;

const steps = [
  { icon: MessageSquareText, title: 'Describe your AI workload', body: 'Enter models, volumes and tokens manually, or review AI-extracted suggestions when server access is configured.' },
  { icon: SlidersHorizontal, title: 'Compare models and pricing strategies', body: 'Explore task-eligible alternatives, caching, batch processing and explicitly justified routing.' },
  { icon: FileCheck2, title: 'Review and share your savings report', body: 'Inspect assumptions. Optional saving and sharing require a configured, verified backend; contact details remain private.' },
] as const;

export function LandingPage() {
  return <><SiteHeader /><main id="main-content">
    <section className="hero" aria-labelledby="hero-title"><Container>
      <p className="hero-eyebrow"><span className="free-label">Free prototype</span><span>No login required</span></p>
      <h1 id="hero-title">Cut your AI bill.<br /><span>Keep the quality.</span></h1>
      <p className="hero-description">Compare LLM costs, discover cheaper models, and uncover caching and batch savings with transparent, evidence-backed estimates.</p>
      <div className="hero-actions"><ButtonLink href="/analyze">Analyse my AI spend</ButtonLink><ButtonLink href="#how-it-works" variant="secondary">See how it works</ButtonLink></div>
      <p className="hero-note">Enter your workloads manually today. Optional AI intake requires configured server access and your review.</p>
      <div className="provider-coverage"><p>Published pricing across the providers you use</p><ul aria-label="Provider coverage"><li>OpenAI</li><li>Anthropic</li><li>Google Gemini</li><li>Mistral</li><li>DeepSeek</li><li>Groq</li></ul></div>
    </Container></section>
    <Container><SampleAnalysis /></Container>
    <section id="how-it-works" className="section how-section" aria-labelledby="how-title"><Container>
      <SectionHeading id="how-title" eyebrow="FROM WORKLOAD TO CLARITY" title="Less guesswork. More headroom.">A practical workflow for finding what can change—and understanding what should stay.</SectionHeading>
      <div className="steps">{steps.map(step => <article key={step.title}><div className="step-icon"><step.icon size={24} strokeWidth={1.5} aria-hidden="true" /></div><h3>{step.title}</h3><p>{step.body}</p></article>)}</div>
    </Container></section>
    <section className="section opportunities-section" aria-labelledby="opportunities-title"><Container>
      <div className="opportunities-heading"><SectionHeading id="opportunities-title" eyebrow="SPEND SMARTER" title="Four levers. One honest estimate.">Compare complete scenarios, so the same saving never gets counted twice.</SectionHeading><p className="opportunities-note"><ShieldCheck size={17} aria-hidden="true" />Deterministic calculations.<br />No AI-generated recommendations.</p></div>
      <div className="opportunities">{opportunities.map(item => <article key={item.label}><div className="opportunity-top"><item.icon size={22} strokeWidth={1.5} aria-hidden="true" /><span>{item.label}</span></div><h3>{item.title}</h3><p>{item.body}</p></article>)}</div>
    </Container></section>
    <section id="why-tokentrim" className="section trust-section" aria-labelledby="trust-title"><Container className="trust-layout">
      <div><SectionHeading id="trust-title" eyebrow="CONFIDENCE COMES FROM CLARITY" title="Nothing hidden in the estimate.">A lower number is only useful if you can understand where it came from.</SectionHeading><ButtonLink href="/methodology" variant="secondary">Explore the methodology</ButtonLink><p className="trust-footnote">No invented quality guarantees.<br />No login required to explore.</p></div>
      <dl className="trust-points"><div><dt><CircleCheck size={18} aria-hidden="true" />Published provider pricing</dt><dd>Official source links and verification dates, with unavailable prices clearly marked.</dd></div><div><dt><CircleCheck size={18} aria-hidden="true" />Task-specific evidence</dt><dd>A model qualifies for the task, not because of its size, price or marketing category.</dd></div><div><dt><CircleCheck size={18} aria-hidden="true" />Transparent assumptions</dt><dd>Cache hits, batch eligibility and routing splits are estimates to validate—not promises.</dd></div><div><dt><CircleCheck size={18} aria-hidden="true" />A snapshot, not a live feed</dt><dd>Catalogue verified 17 December 2026. Provider prices and availability can change.</dd></div></dl>
    </Container></section>
    <section id="faq" className="section faq-section" aria-labelledby="faq-title"><Container className="faq-layout"><SectionHeading id="faq-title" eyebrow="GOOD QUESTIONS" title="Know what’s behind the numbers.">The details matter. Here are the ones to start with.</SectionHeading><div className="faq-list">{FAQS.map(faq => <details key={faq.question}><summary>{faq.question}<span className="faq-indicator" aria-hidden="true">+</span></summary><p>{faq.answer}</p></details>)}</div></Container></section>
    <section className="closing-section" aria-labelledby="closing-title"><Container><p className="eyebrow">YOUR NEXT DECISION, A LITTLE CLEARER</p><h2 id="closing-title">Find the spend worth trimming.</h2><p>Start with a transparent example. See what changes—and why.</p><ButtonLink href="#example">Explore the sample analysis</ButtonLink></Container></section>
  </main><SiteFooter /></>;
}
