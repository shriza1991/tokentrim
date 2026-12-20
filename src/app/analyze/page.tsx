import type { Metadata } from 'next';
import { SiteFooter, SiteHeader } from '@/components/site-shell';
import { Container } from '@/components/ui';
import { WorkloadForm } from '@/components/workload-form';
import { backendEnabled } from '@/lib/backend/db';

export const metadata: Metadata = { title: 'Analyse your AI spend', description: 'Enter multiple LLM workloads and calculate transparent cost estimates using published pricing.' };

export default function AnalyzePage() {
  return <><SiteHeader /><main id="main-content" className="utility-main"><Container>
    <p className="eyebrow">YOUR WORKLOADS · TRANSPARENT ESTIMATES</p><h1>Analyse your AI spend.</h1>
    <p className="utility-description">Enter workloads manually or use optional AI extraction, then review every suggested value. Calculations run locally. Drafts stay in this browser; public saving and contact capture are optional and require a configured, verified backend.</p>
    <WorkloadForm backendAvailable={backendEnabled()} />
  </Container></main><SiteFooter /></>;
}
