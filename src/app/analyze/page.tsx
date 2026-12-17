import type { Metadata } from 'next';
import { SiteFooter, SiteHeader } from '@/components/site-shell';
import { ButtonLink, Container, Surface } from '@/components/ui';

export const metadata: Metadata = { title: 'Workload intake — coming next', description: 'Personal workload intake is not available yet. Explore the working TokenTrim sample analysis.' };

export default function AnalyzePage() {
  return <><SiteHeader /><main id="main-content" className="utility-main"><Container>
    <p className="eyebrow">PERSONAL WORKLOAD INTAKE · COMING NEXT</p><h1>Your workload deserves a clear estimate.</h1>
    <p className="utility-description">The pricing catalogue and cost engine are ready. The personal workload form is still being built, so you cannot submit or save an analysis here yet.</p>
    <div className="utility-actions"><ButtonLink href="/#example">Explore the working sample</ButtonLink><ButtonLink href="/methodology" variant="secondary">Read the methodology</ButtonLink></div>
    <Surface className="utility-panel"><h2>What you can do today</h2><p>Compare the sample classification workload, change its cache and batch assumptions, or see how we handle a task without a defensible alternative. No login or API key is needed.</p></Surface>
  </Container></main><SiteFooter /></>;
}
