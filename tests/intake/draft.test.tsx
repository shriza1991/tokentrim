import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorkloadForm } from '../../src/components/workload-form';
import { calculateDrafts, newDraft, restoreDrafts, serializeDrafts, type WorkloadDraft } from '../../src/lib/intake/draft';

const valid = (id: string): WorkloadDraft => ({ ...newDraft(id), provider: 'anthropic', modelId: 'claude-sonnet-5-5', monthlyRequests: '1000', inputTokens: '2000', outputTokens: '1000', task: 'classification-extraction', qualityRequirement: 'cheapest-that-works' });

describe('persistent workload intake', () => {
  it('round-trips multiple drafts including incomplete and invalid edits without silently zeroing them', () => {
    const drafts = [valid('one'), { ...newDraft('two'), monthlyRequests: '', inputTokens: '-1', modelId: 'retired-model' }];
    expect(restoreDrafts(serializeDrafts(drafts))).toEqual({ status: 'restored', rows: drafts });
    expect(calculateDrafts(drafts).status).toBe('error');
  });
  it('rejects malformed storage and duplicate IDs safely', () => {
    expect(restoreDrafts(null)).toEqual({ status: 'empty' });
    for (const json of ['broken', '{}', '{"version":1,"rows":[]}', serializeDrafts([valid('same'), valid('same')])]) expect(restoreDrafts(json)).toEqual({ status: 'invalid' });
  });
  it('passes multiple controlled rows to the real engine with Meterline disabled', () => {
    const result = calculateDrafts([valid('one'), { ...valid('two'), monthlyRequests: '2000' }]);
    expect(result.status).toBe('success');
    if (result.status !== 'success') return;
    expect(result.lines).toHaveLength(2);
    expect(result.totals.baselineMonthlyCost).toBe(42);
    expect(result.totals.optimisedMonthlyCost).toBeCloseTo(2.1);
    expect(result.totals.annualSavings).toBeCloseTo(478.8);
    expect(result.totals.savings.meterline).toBe(0);
  });
  it('keeps unavailable models, blanks and DeepSeek period failures as structured validation errors', () => {
    for (const draft of [{ ...valid('one'), modelId: 'unknown' }, { ...valid('one'), monthlyRequests: '' }, { ...valid('one'), provider: 'groq' as const, modelId: 'llama-3.3-70b-versatile' }, { ...valid('one'), provider: 'deepseek' as const, modelId: 'deepseek-flash' }]) {
      const result = calculateDrafts([draft]);
      expect(result.status).toBe('error');
      if (result.status === 'error') expect(result.errors[0]?.lineId).toBe('one');
    }
    expect(calculateDrafts([{ ...valid('deep'), provider: 'deepseek', modelId: 'deepseek-flash', pricingPeriod: 'peak' }]).status).toBe('success');
  });
  it('renders labelled fields, row actions, storage notice and discount policy', () => {
    const markup = renderToStaticMarkup(<WorkloadForm />);
    for (const label of ['Monthly requests', 'Average input tokens', 'Average output tokens', 'Task', 'Quality requirement', 'Repeated prefix (%)', 'Batch-eligible requests (%)', 'Add workload', 'Remove workload', 'Calculate savings', 'Meterline discount is OFF']) expect(markup).toContain(label);
    expect(markup).toContain('for="workload-1-monthlyRequests"');
    expect(markup).toContain('id="workload-1-monthlyRequests"');
  });
});
