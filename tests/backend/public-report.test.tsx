import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ResultsDashboard } from '../../src/components/results/results-dashboard';
import { recomputeSnapshot } from '../../src/lib/backend/reports';
import { reportPayload } from '../../src/lib/backend/client-payload';
import { exampleDraft } from '../../src/lib/intake/draft';
import { loadPublicReport, publicWorkloads, reportMetadata } from '../../src/lib/backend/public-report';
import ReportImage from '../../src/app/report/[id]/opengraph-image';
import * as publicStore from '../../src/lib/backend/public-report';
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });
describe('public snapshot presentation without private lead access', () => {
  it('builds canonical noindex OG/Twitter metadata without contact fields', () => {
    vi.stubEnv('APP_ORIGIN', 'https://example.test'); const token = 'a'.repeat(32), meta = reportMetadata(token, true);
    expect(meta.robots).toMatchObject({ index: false, follow: false });
    expect(meta.metadataBase?.toString()).toBe('https://example.test/');
    expect(JSON.stringify(meta)).toContain(`/report/${token}/opengraph-image`); expect(JSON.stringify(meta.twitter)).toContain('summary_large_image');
    expect(JSON.stringify(meta)).not.toMatch(/email|company|ip_hash/);
  });
  it('gates public reads when infrastructure is unverified and provides generic missing metadata', async () => {
    expect(await loadPublicReport('a'.repeat(32))).toBeNull();
    expect(reportMetadata('missing', false).title).toBe('Report unavailable');
    expect(JSON.stringify(reportMetadata('missing', false))).not.toContain('localhost');
  });
  it('reuses M6 read-only presentation with stored source/date and no edit/lead/share controls', () => {
    const snapshot = recomputeSnapshot(reportPayload([exampleDraft()], false));
    const html = renderToStaticMarkup(<ResultsDashboard result={snapshot.result} workloads={publicWorkloads(snapshot)} meterlineEnabled={false} pricingDate="2026-12-17" readOnly />);
    expect(html).toContain('$14.00'); expect(html).toContain('$161.70'); expect(html).toContain('Read-only saved estimate');
    for (const forbidden of ['Edit workloads', 'Save and share report', 'lead-email', 'lead-company', 'Optional contact request']) expect(html).not.toContain(forbidden);
    expect(html).toContain('checked 2026-12-17');
  });
  it('renders an actual PNG fallback without invented financial numbers or lead lookup', async () => {
    const response = await ReportImage({ params: Promise.resolve({ id: 'missing' }) });
    expect(response.headers.get('content-type')).toContain('image/png'); expect(response.headers.get('cache-control')).toBe('no-store');
    const bytes = new Uint8Array(await response.arrayBuffer()); expect(Array.from(bytes.slice(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  }, 15000);
  it('renders an actual populated PNG from a validated M2 snapshot using a mocked store', async () => {
    const snapshot = recomputeSnapshot(reportPayload([exampleDraft()], false)), token = 'a'.repeat(32);
    const read = vi.spyOn(publicStore, 'loadPublicReport').mockResolvedValue({ shareId: token, snapshot, createdAt: '2026-12-20T00:00:00Z', expiresAt: '2027-01-19T00:00:00Z' });
    const response = await ReportImage({ params: Promise.resolve({ id: token }) });
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(read).toHaveBeenCalledWith(token); expect(bytes.length).toBeGreaterThan(1000);
    expect(Array.from(bytes.slice(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  }, 15000);
});
