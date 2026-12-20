// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ResultsDashboard, type SuccessfulResult } from '../../src/components/results/results-dashboard';
import { SavingsBreakdown } from '../../src/components/results/savings-breakdown';
import { usd } from '../../src/components/results/presentation';
import { WorkloadForm } from '../../src/components/workload-form';
import { optimiseWorkloads, type EngineOptions, type WorkloadLine } from '../../src/lib/cost-engine';
import { exampleDraft, newDraft, serializeDrafts, STORAGE_KEY, type WorkloadDraft } from '../../src/lib/intake/draft';
import { normaliseExtraction } from '../../src/lib/intake/extraction';
import { fixture, description } from '../intake/ai-fixture';

vi.setConfig({ testTimeout: 15000 });
beforeEach(() => { localStorage.clear(); vi.spyOn(window, 'confirm').mockReturnValue(true); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const input = (patch: Partial<WorkloadLine> = {}): WorkloadLine => ({ id: 'one', provider: 'anthropic', modelId: 'claude-sonnet-5-5', monthlyRequests: 1000, inputTokens: 2000, outputTokens: 1000, task: 'classification-extraction', qualityRequirement: 'cheapest-that-works', repeatedPrefixPercent: 50, batchEligiblePercent: 50, ...patch });
const draft = (line: WorkloadLine): WorkloadDraft => ({ ...newDraft(line.id), ...line, monthlyRequests: String(line.monthlyRequests), inputTokens: String(line.inputTokens), outputTokens: String(line.outputTokens), repeatedPrefixPercent: String(line.repeatedPrefixPercent), batchEligiblePercent: String(line.batchEligiblePercent), pricingPeriod: line.pricingPeriod ?? '' });
function analyse(lines = [input()], options: EngineOptions = {}): SuccessfulResult {
  const result = optimiseWorkloads(lines, { meterlineEnabled: false, ...options });
  if (result.status !== 'success') throw new Error(JSON.stringify(result.errors));
  return result;
}
function dashboard(lines = [input()], options: EngineOptions = {}) {
  const result = analyse(lines, options);
  const callbacks = { onMeterlineChange: vi.fn(), onEdit: vi.fn(), onRecalculate: vi.fn() };
  render(<ResultsDashboard result={result} workloads={lines.map(draft)} meterlineEnabled={options.meterlineEnabled === true} {...callbacks} />);
  return { result, ...callbacks, summary: screen.getByRole('region', { name: 'Spend summary' }) };
}
function metric(summary: HTMLElement, name: string) {
  return within(summary).getByText(name, { selector: 'dt', exact: true }).nextElementSibling?.textContent;
}
async function form(rows = [exampleDraft()]) {
  localStorage.setItem(STORAGE_KEY, serializeDrafts(rows)); const user = userEvent.setup(); render(<WorkloadForm />);
  await user.click(screen.getByRole('button', { name: 'Calculate savings' })); return user;
}

describe('transparent engine-backed results', () => {
  it('renders exact independently expected current, optimised, monthly/annual savings and percentage', () => {
    const { summary } = dashboard();
    expect(metric(summary, 'Current monthly spend')).toBe('$14.00');
    expect(metric(summary, 'Optimised monthly spend')).toBe('$0.52');
    expect(metric(summary, 'Estimated monthly savings')).toBe('$13.48');
    expect(metric(summary, 'Annual savings')).toBe('$161.70');
    expect(metric(summary, 'Percentage saved')).toBe('96.3%');
    expect((screen.getByRole('checkbox', { name: /Include hypothetical Meterline/ }) as HTMLInputElement).checked).toBe(false);
  });
  it('renders multiple workload identities, inputs and per-line engine recommendations', () => {
    dashboard([input(), input({ id: 'two', monthlyRequests: 2000, task: 'rag-qa' })]);
    const cards = screen.getAllByRole('article').filter(card => card.classList.contains('workload-result'));
    expect(cards).toHaveLength(2);
    expect(within(cards[1]!).getByText('RAG / Q&A')).toBeTruthy();
    expect(within(cards[1]!).getByText('2,000', { selector: 'dd' })).toBeTruthy();
    expect(within(cards[0]!).getByText(/100% of requests/)).toBeTruthy();
    expect(within(cards[0]!).getByText('Full model replacement')).toBeTruthy();
  });
  it('renders exactly the top three alternatives returned by M2 with tier and comparable costs', () => {
    const { result } = dashboard([input({ task: 'code-generation', qualityRequirement: 'good-enough' })]);
    expect(result.lines[0]?.alternatives).toHaveLength(3);
    const cards = screen.getAllByRole('article').filter(card => card.classList.contains('alternative-card'));
    expect(cards).toHaveLength(3);
    result.lines[0]?.alternatives.forEach((alternative, index) => {
      expect(within(cards[index]!).getByRole('heading', { name: alternative.model.displayName })).toBeTruthy();
      expect(within(cards[index]!).getByText(`${usd(alternative.monthlyCost)} / month`)).toBeTruthy();
      expect(within(cards[index]!).getByText(alternative.model.tier, { selector: 'strong' })).toBeTruthy();
    });
  });
  it('explains zero alternatives and retains eligible processing-only savings', () => {
    const { result } = dashboard([input({ task: 'rag-qa' })]);
    expect(result.lines[0]?.alternatives).toEqual([]);
    expect(screen.getByText(/No defensible model alternatives are known/)).toBeTruthy();
    expect(screen.getByText(/Eligible processing-only savings/)).toBeTruthy();
    expect(screen.getByText('Retain current model')).toBeTruthy();
  });
  it('shows actual negative model-stage contributions as a cost increase on the left', () => {
    const lines = [input({ provider: 'groq', modelId: 'openai/gpt-oss-20b', outputTokens: 1500, repeatedPrefixPercent: 100, batchEligiblePercent: 0 })];
    const { result } = dashboard(lines, { caching: { 'anthropic:claude-haiku-5-5': { mechanism: 'explicit', hitRatePercent: 90, retentionSeconds: 300, maxReuseGapSeconds: 60 } } });
    expect(result.totals.savings.modelSelectionOrRouting).toBeCloseTo(-0.07);
    expect(result.totals.optimisedMonthlyCost).toBeCloseTo(0.793);
    const chart = screen.getByRole('figure', { name: 'Monthly savings by lever' });
    expect(within(chart).getByText('-$0.07 · cost increase')).toBeTruthy();
    expect(chart.querySelector('.lever-negative')?.getAttribute('data-contribution')).toBe(String(result.totals.savings.modelSelectionOrRouting));
  });
  it.each([false, true])('charts only incremental contributions without double-counting (Meterline %s)', meterlineEnabled => {
    const { result } = dashboard([input(), input({ id: 'two', monthlyRequests: 321 })], { meterlineEnabled });
    const chart = screen.getByRole('figure', { name: 'Monthly savings by lever' });
    const bars = chart.querySelectorAll('[data-contribution]');
    const sum = Array.from(bars).reduce((total, bar) => total + Number(bar.getAttribute('data-contribution')), 0);
    expect(bars.length).toBe(meterlineEnabled ? 4 : 3);
    expect(sum).toBeCloseTo(result.totals.baselineMonthlyCost - result.totals.finalMonthlyCost, 12);
    expect(within(chart).getByText(/incremental dollar changes/)).toBeTruthy();
  });
  it('reruns the existing intake adapter for the Meterline toggle and preserves control focus', async () => {
    const user = await form(); const checkbox = screen.getByRole('checkbox', { name: /Include hypothetical Meterline/ });
    const before = screen.getByRole('region', { name: 'Spend summary' });
    expect(metric(before, 'Optimised monthly spend')).toBe('$0.52');
    await user.click(checkbox);
    const expected = analyse([input()], { meterlineEnabled: true });
    const after = screen.getByRole('region', { name: 'Spend summary' });
    expect(metric(after, 'Estimated monthly savings')).toBe(usd(expected.totals.monthlySavings));
    expect(metric(after, 'Annual savings')).toBe(usd(expected.totals.annualSavings));
    expect(metric(after, 'Optimised monthly spend')).toBe('$0.52');
    expect(within(after).getByText(usd(expected.totals.finalMonthlyCost), { selector: 'strong' })).toBeTruthy();
    expect(document.activeElement).toBe(checkbox);
    await user.click(checkbox); expect(metric(screen.getByRole('region', { name: 'Spend summary' }), 'Annual savings')).toBe('$161.70');
  });
  it('shows the high-potential CTA only above $1,000/month and makes no commercial promise', () => {
    const { onMeterlineChange } = dashboard([input({ monthlyRequests: 100000 })]);
    expect(screen.getByRole('heading', { name: 'High estimated savings potential' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Explore hypothetical Meterline discount' })); expect(onMeterlineChange).toHaveBeenCalledWith(true);
    expect(screen.getByText(/not a verified commercial quote or guaranteed offer/)).toBeTruthy();
  });
  it('does not show the high-potential CTA at exactly $1,000/month', () => {
    const { result } = dashboard([input({ task: 'rag-qa', monthlyRequests: 200000, inputTokens: 0, outputTokens: 1000, repeatedPrefixPercent: 0, batchEligiblePercent: 100 })]);
    expect(result.totals.monthlySavings).toBe(1000);
    expect(screen.queryByRole('heading', { name: 'High estimated savings potential' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Explore hypothetical Meterline discount' })).toBeNull();
  });
  it('keeps low savings honest and describes notifications without collecting interest', async () => {
    dashboard();
    expect(screen.getByRole('heading', { name: 'Limited estimated savings' })).toBeTruthy();
    fireEvent.click(screen.getByText('About future price-drop notifications'));
    expect(screen.getByText(/No email or notification interest is collected or saved/)).toBeTruthy();
    expect(screen.getByRole('form', { name: 'Optional contact request' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Email (required)' }).matches(':disabled')).toBe(true);
  });
  it('renders a meaningful zero-spend result with finite zero percentages and no high CTA', () => {
    const { summary } = dashboard([input({ monthlyRequests: 0 })]);
    expect(screen.getByRole('heading', { name: 'No monthly spend to optimise' })).toBeTruthy();
    expect(metric(summary, 'Percentage saved')).toBe('0%');
    expect(metric(summary, 'Annual savings')).toBe('$0.00');
    expect(screen.getByText(/Not applicable to a zero baseline/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Explore hypothetical Meterline/ })).toBeNull();
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
  });
  it('preserves positive sub-cent values in summary and formats extremely tiny values explicitly', () => {
    const { summary } = dashboard([input({ provider: 'openai', modelId: 'gpt-6-luna', monthlyRequests: 1, inputTokens: 1, outputTokens: 0, task: 'rag-qa', repeatedPrefixPercent: 0, batchEligiblePercent: 0 })]);
    expect(metric(summary, 'Current monthly spend')).toBe('$0.0000001');
    expect(usd(1e-12)).toBe('$1.000e-12'); expect(usd(-1e-12)).toBe('-$1.000e-12');
    expect(screen.getByText(/Sub-cent amounts use extra precision/)).toBeTruthy();
  });
  it('links official pricing/task evidence with snapshot, exclusions and comparable-token caveats', () => {
    const { result } = dashboard();
    const source = result.lines[0]!.alternatives[0]!.sources[0]!;
    expect(screen.getAllByRole('link').some(link => link.getAttribute('href') === source.url)).toBe(true);
    expect(screen.getAllByText(/checked 2026-12-17/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Equal estimated token counts across models do not guarantee equal quality/)).toBeTruthy();
    expect(screen.getByText(/regional\/premium processing, multimodal fees/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Task-specific quality methodology' }).getAttribute('href')).toBe('/methodology');
  });
  it('focuses the result heading after calculation, supports editing and clears stale results', async () => {
    const user = await form(); const heading = screen.getByRole('heading', { name: 'Your estimated savings' });
    expect(document.activeElement).toBe(heading);
    await user.click(screen.getByRole('button', { name: 'Edit workloads' })); expect(document.activeElement).toBe(screen.getByLabelText('Provider'));
    expect((screen.getByLabelText('Monthly requests') as HTMLInputElement).value).toBe('1000');
    fireEvent.change(screen.getByLabelText('Monthly requests'), { target: { value: '2000' } });
    expect(screen.queryByRole('region', { name: 'Your estimated savings' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Calculate savings' })); expect(metric(screen.getByRole('region', { name: 'Spend summary' }), 'Current monthly spend')).toBe('$28.00');
  });
  it('renders reviewed AI-imported workloads through the same dashboard', async () => {
    const rows = normaliseExtraction(fixture, description, 'reviewed'); const user = await form(rows);
    expect(screen.queryByRole('region', { name: 'Your estimated savings' })).toBeNull();
    await user.click(screen.getByRole('checkbox', { name: /I have reviewed all AI/ }));
    await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    expect(screen.getByText(/AI-extracted workload, reviewed by you/)).toBeTruthy();
    expect(metric(screen.getByRole('region', { name: 'Spend summary' }), 'Current monthly spend')).toBe('$14.00');
  });
  it('returns focus to results when the unchanged form is submitted again', async () => {
    const user = await form();
    await user.click(screen.getByRole('button', { name: 'Edit workloads' }));
    expect(document.activeElement).toBe(screen.getByLabelText('Provider'));
    await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Your estimated savings' }));
  });
  it('recalculates accessibly without calling AI or losing entered values', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch'); const user = await form();
    await user.click(screen.getByRole('button', { name: 'Recalculate estimate' }));
    expect(metric(screen.getByRole('region', { name: 'Spend summary' }), 'Current monthly spend')).toBe('$14.00');
    expect((screen.getByLabelText('Average input tokens') as HTMLInputElement).value).toBe('2000'); expect(fetcher).not.toHaveBeenCalled();
  });
  it('renders an all-zero lever chart without false bars', () => {
    const result = analyse([input({ task: 'rag-qa', repeatedPrefixPercent: 0, batchEligiblePercent: 0 })]);
    render(<SavingsBreakdown savings={result.totals.savings} monthlySavings={result.totals.monthlySavings} meterlineEnabled={false} />);
    expect(Array.from(document.querySelectorAll<HTMLElement>('.lever-bar')).every(bar => bar.style.width === '0%')).toBe(true);
    expect(screen.getAllByText('$0.00 · no change')).toHaveLength(3);
  });
});
