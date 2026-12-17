import type { Metadata } from 'next';
import { SiteFooter, SiteHeader } from '@/components/site-shell';
import { ButtonLink, Container, Surface } from '@/components/ui';

export const metadata: Metadata = { title: 'Model quality methodology', description: 'How TokenTrim separates evidence, engineering judgment and uncertain model capabilities.' };

export default function MethodologyPage() {
  return <><SiteHeader /><main id="main-content" className="utility-main"><Container>
    <p className="eyebrow">EVIDENCE BEFORE ALTERNATIVES</p><h1>Cheaper only helps if it works for the task.</h1>
    <p className="utility-description">Quality is specific to the job. A model’s price, size or flagship label does not establish how well it will handle your workload.</p>
    <div className="methodology-list"><Surface><h2>Must stay frontier</h2><p>Requires current comparative benchmark evidence supporting a frontier placement for that task. Evidence for coding does not automatically establish grounded Q&A or summarisation quality.</p></Surface><Surface><h2>Good enough is fine</h2><p>Permits capable or frontier models with cited task evidence. Some placements use documented provider use cases; those are engineering judgments, not independent quality guarantees.</p></Surface><Surface><h2>Cheapest that works</h2><p>Also permits basic, bounded tasks with cited support. This is the classification sample’s floor. Basic eligibility still requires validation on representative workload data.</p></Surface><Surface><h2>When we do not know, we say so.</h2><p>Uncertain placements are excluded from every recommendation tier. RAG/Q&A remains uncertain in this snapshot. Haiku supports basic short summaries, but stronger summary tiers remain uncertain. Current spend can still be calculated when no alternative qualifies.</p></Surface></div>
    <Surface className="utility-panel"><h2>One scenario at a time</h2><p>The engine compares full model replacement and justified routing as alternative strategies, then accounts for model-specific caching and batch rules. Incremental savings reconcile to the final estimate. Equal estimated token counts do not guarantee equal answer quality.</p></Surface>
    <div className="utility-actions"><ButtonLink href="/#example">Explore the sample</ButtonLink><ButtonLink href="https://github.com/shriza1991/tokentrim/blob/main/MODEL_TIERS.md" variant="secondary">Full quality evidence ledger</ButtonLink></div>
  </Container></main><SiteFooter /></>;
}
