import type { Metadata } from 'next';
import { backendEnabled, database } from './db';
import { canonicalOrigin } from './http';
import { readReport } from './reports';
import { newDraft, type WorkloadDraft } from '@/lib/intake/draft';
import type { PublicSnapshot } from './contracts';

export async function loadPublicReport(id: string) {
  if (!backendEnabled()) return null;
  try { canonicalOrigin(); return await readReport(database(), id); } catch { return null; }
}
export function publicWorkloads(snapshot: PublicSnapshot): WorkloadDraft[] {
  return snapshot.workloads.map((line, index) => ({ ...newDraft(`workload-${index + 1}`), ...line, monthlyRequests: String(line.monthlyRequests), inputTokens: String(line.inputTokens), outputTokens: String(line.outputTokens), repeatedPrefixPercent: String(line.repeatedPrefixPercent), batchEligiblePercent: String(line.batchEligiblePercent), pricingPeriod: line.pricingPeriod ?? '' }));
}
export function reportMetadata(id: string, exists: boolean): Metadata {
  const base: Metadata = { title: exists ? 'Estimated LLM savings report' : 'Report unavailable', robots: { index: false, follow: false, noarchive: true } };
  if (!exists) return { ...base, openGraph: { title: 'Report unavailable', images: [] }, twitter: { card: 'summary', images: [] } };
  const url = `${canonicalOrigin()}/report/${id}`, image = `${url}/opengraph-image`;
  return { ...base, metadataBase: new URL(canonicalOrigin()), description: 'A saved, user-estimated LLM workload analysis. Pricing and quality assumptions apply.', alternates: { canonical: url },
    openGraph: { title: 'TokenTrim — Estimated LLM savings', description: 'Estimated costs and savings from a saved deterministic snapshot.', url, type: 'website', images: [{ url: image, width: 1200, height: 630, alt: 'TokenTrim estimated savings snapshot' }] },
    twitter: { card: 'summary_large_image', title: 'TokenTrim — Estimated LLM savings', images: [image] } };
}
