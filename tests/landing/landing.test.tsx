import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LandingPage } from '../../src/components/landing-page';
import { FAQS } from '../../src/components/landing-content';
import AnalyzePage from '../../src/app/analyze/page';
import SourcesPage from '../../src/app/sources/page';
import MethodologyPage from '../../src/app/methodology/page';
import { analyseSample, DEFAULT_SAMPLE_SETTINGS, formatUsd, SAMPLE_LABEL, sampleWorkload } from '../../src/lib/demo/sample-analysis';
import { optimiseWorkloads } from '../../src/lib/cost-engine';
import { PRICING_SOURCE_URLS } from '../../src/lib/pricing/catalog';

const html = () => renderToStaticMarkup(<LandingPage />);
const textContent = (markup: string) => markup.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#x27;/g, "'");

describe('landing page and deterministic demonstration', () => {
  it('server-renders the requested headline with exactly one h1 and a main landmark', () => {
    const markup = html();
    expect(textContent(markup)).toContain('Cut your AI bill.Keep the quality.');
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
    expect(markup).toContain('<main id="main-content">');
    for (const id of ['how-it-works', 'why-tokentrim', 'example', 'faq']) expect(markup).toContain(`id="${id}"`);
  });
  it('uses valid CTA routes and functional section destinations', () => {
    const markup = html();
    expect(markup).toMatch(/href="\/analyze"[^>]*>Analyse my AI spend/);
    const ids = new Set([...markup.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
    const routes = new Set(['/', '/analyze', '/sources', '/methodology']);
    for (const match of markup.matchAll(/href="([^"]+)"/g)) {
      const href = match[1] ?? '';
      if (href.includes('#')) expect(ids.has(href.split('#')[1])).toBe(true);
      else if (href.startsWith('/')) expect(routes.has(href)).toBe(true);
    }
  });
  it('labels illustrative data and the unfinished workload intake honestly', () => {
    const content = textContent(html());
    expect(content).toContain(SAMPLE_LABEL);
    expect(content).toContain('Free prototype');
    expect(content).toContain('No login required');
    expect(content).toContain('Enter your workloads manually today');
    expect(content).toContain('Optional AI intake requires configured server access and your review');
    expect(content).toContain('not a verified commercial quote');
    expect(content).not.toMatch(/trusted by|guaranteed savings|customers saved/i);
  });
  it('gets default display figures from the public engine and an independent scaled fixture', () => {
    const sample = analyseSample('classification');
    expect(sample.status).toBe('success');
    if (sample.status !== 'success') return;
    // Independent 100k-request version of the M2 reference fixture.
    expect(sample.totals.baselineMonthlyCost).toBe(1400);
    expect(sample.totals.optimisedMonthlyCost).toBeCloseTo(46.6125, 10);
    expect(sample.totals.annualSavings).toBeCloseTo(16240.65, 9);
    const markup = textContent(html());
    for (const amount of [sample.totals.baselineMonthlyCost, sample.totals.optimisedMonthlyCost, sample.totals.annualSavings]) expect(markup).toContain(formatUsd(amount));
    const direct = optimiseWorkloads([sampleWorkload('classification', DEFAULT_SAMPLE_SETTINGS)], {
      asOf: '2026-12-17', meterlineEnabled: false,
      caching: { 'anthropic:claude-haiku-5-5': { mechanism: 'explicit', hitRatePercent: 90, retentionSeconds: 300, maxReuseGapSeconds: 60 } },
    });
    expect(sample).toEqual(direct);
  });
  it('recomputes genuine sample control changes and separates the assignment discount', () => {
    const plain = analyseSample('classification', { caching: false, batch: false, meterline: false });
    const discount = analyseSample('classification', { ...DEFAULT_SAMPLE_SETTINGS, meterline: true });
    expect(plain.status === 'success' && plain.totals.optimisedMonthlyCost).toBeCloseTo(70);
    expect(discount.status === 'success' && discount.totals.finalMonthlyCost).toBeCloseTo(37.29);
    expect(discount.status === 'success' && discount.totals.savings.meterline).toBeCloseTo(9.3225);
  });
  it('retains zero independent savings for the uncertain RAG sample', () => {
    const sample = analyseSample('rag');
    expect(sample.status).toBe('success');
    if (sample.status !== 'success') return;
    expect(sample.totals.baselineMonthlyCost).toBe(1400);
    expect(sample.totals.optimisedMonthlyCost).toBe(1400);
    expect(sample.totals.annualSavings).toBe(0);
    expect(sample.lines[0]?.alternatives).toEqual([]);
  });
  it('provides labelled native controls, navigation landmarks and at least five native FAQ disclosures', () => {
    const markup = html();
    expect(markup).toContain('aria-label="Main navigation"');
    expect(markup).toContain('aria-label="Mobile navigation"');
    expect(markup).toContain('aria-label="Footer navigation"');
    expect(markup).toContain('aria-label="Choose a sample workload"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup.match(/type="checkbox"/g)).toHaveLength(3);
    expect(FAQS.length).toBeGreaterThanOrEqual(5);
    for (const { question } of FAQS) expect(textContent(markup)).toContain(question);
    expect(markup.match(/<details\b/g)?.length).toBeGreaterThanOrEqual(FAQS.length);
  });
  it('provides the intake form and clearly qualifies backend availability', () => {
    const markup = renderToStaticMarkup(<AnalyzePage />);
    expect(textContent(markup)).toContain('public saving and contact capture are optional and require a configured, verified backend');
    expect(markup).toContain('aria-label="Multi-workload cost analysis"');
    expect(markup).toContain('Calculate savings');
    expect(markup).toMatch(/<form\b/);
  });
  it('renders official source links and a methodology that preserves uncertainty', () => {
    const pricing = renderToStaticMarkup(<SourcesPage />);
    for (const url of Object.values(PRICING_SOURCE_URLS)) expect(pricing).toContain(`href="${url}"`);
    expect(pricing).toMatch(/datetime="2026-12-17"/i);
    const methodology = textContent(renderToStaticMarkup(<MethodologyPage />));
    expect(methodology).toContain('RAG/Q&A remains uncertain');
    expect(methodology).toContain('Equal estimated token counts do not guarantee equal answer quality');
  });
});
