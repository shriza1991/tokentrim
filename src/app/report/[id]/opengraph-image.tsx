import { ImageResponse } from 'next/og';
import { loadPublicReport } from '@/lib/backend/public-report';
import { usd } from '@/components/results/presentation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const alt = 'TokenTrim — Estimated LLM cost and annual savings';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function ReportImage({ params }: { params: Promise<{ id: string }> }) {
  const record = await loadPublicReport((await params).id), totals = record?.snapshot.result.totals;
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: 64, background: '#f8f9f5', color: '#192321', fontFamily: 'sans-serif' }}>
    <div style={{ display: 'flex', fontSize: 42, fontWeight: 700, marginBottom: 28 }}>TokenTrim.</div>
    <div style={{ display: 'flex', fontSize: 30, marginBottom: 36 }}>{totals ? 'Estimated LLM savings — saved snapshot' : 'Report unavailable or expired'}</div>
    {totals && <div style={{ display: 'flex', gap: 28 }}>{[
      ['Baseline monthly', usd(totals.baselineMonthlyCost)], ['Optimised monthly', usd(totals.optimisedMonthlyCost)], ['Estimated annual savings', usd(totals.annualSavings)],
    ].map(([label, value]) => <div key={label} style={{ display: 'flex', flexDirection: 'column', width: 335, padding: 24, background: 'white', border: '1px solid #dfe4dd', borderRadius: 12 }}><div style={{ display: 'flex', fontSize: 20, marginBottom: 20 }}>{label}</div><div style={{ display: 'flex', fontSize: 32, fontWeight: 600, color: '#047455', wordBreak: 'break-all' }}>{value}</div></div>)}</div>}
    <div style={{ display: 'flex', marginTop: 35, fontSize: 19 }}>{totals ? `Snapshot ${record.snapshot.pricingDate}. Optimised monthly is before Meterline; annual savings ${record.snapshot.options.meterlineEnabled ? 'include its hypothetical assumption' : 'exclude Meterline'}.` : 'No financial figures are available. No lead information is disclosed.'}</div>
    <div style={{ display: 'flex', marginTop: 18, fontSize: 18 }}>Estimates, not guaranteed invoices or model quality.</div>
  </div>, { ...size, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, noarchive' } });
}
