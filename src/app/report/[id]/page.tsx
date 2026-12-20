import { notFound } from 'next/navigation';
import { ResultsDashboard } from '@/components/results/results-dashboard';
import { SiteFooter, SiteHeader } from '@/components/site-shell';
import { Container } from '@/components/ui';
import { loadPublicReport, publicWorkloads, reportMetadata } from '@/lib/backend/public-report';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Context) {
  const { id } = await params; const record = await loadPublicReport(id);
  return reportMetadata(id, Boolean(record));
}
export default async function ReportPage({ params }: Context) {
  const { id } = await params; const record = await loadPublicReport(id);
  if (!record) notFound();
  return <><SiteHeader /><main id="main-content" className="utility-main"><Container>
    <p className="eyebrow">PUBLIC SAVED SNAPSHOT · USER ESTIMATES</p><h1>Estimated LLM savings report</h1>
    <p>Created <time dateTime={record.createdAt}>{record.createdAt.slice(0, 10)} UTC</time>. Expires <time dateTime={record.expiresAt}>{record.expiresAt.slice(0, 10)} UTC</time>. No contact details or raw AI description are part of this report.</p>
    <ResultsDashboard result={record.snapshot.result} workloads={publicWorkloads(record.snapshot)} meterlineEnabled={record.snapshot.options.meterlineEnabled} pricingDate={record.snapshot.pricingDate} readOnly />
  </Container></main><SiteFooter /></>;
}
