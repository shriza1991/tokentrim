import { describe, expect, it } from 'vitest';
import { addDraft, cacheSupport, calculateDrafts, editDrafts, EMPTY_CACHE, errorId, exampleDraft, fieldErrors, MAX_ROWS, newDraft, removeDraft, restoreDrafts, serializeDrafts, updateCache } from '../../src/lib/intake/draft';
import { getModel } from '../../src/lib/pricing/queries';

describe('M4 validation and cache adapter', () => {
  it.each(['', '-1', 'Infinity', 'NaN', '0.5'])('maps invalid whole counts without replacing the original text: %s', value => {
    const draft = { ...exampleDraft(), monthlyRequests: value };
    const result = calculateDrafts([draft]);
    expect(result.status).toBe('error');
    if (result.status !== 'error') return;
    expect(fieldErrors(result.errors, draft.id, 'monthlyRequests').length).toBeGreaterThan(0);
    expect(draft.monthlyRequests).toBe(value);
    expect(errorId(draft.id, 'monthlyRequests')).toBe('example-1-monthlyRequests-error');
  });
  it('maps unknown/restricted models and context limits to actionable controls', () => {
    const unknown = calculateDrafts([{ ...exampleDraft(), modelId: 'missing' }]);
    expect(unknown.status === 'error' && unknown.errors[0]?.message).toContain('no longer in the catalogue');
    const restricted = calculateDrafts([{ ...exampleDraft(), provider: 'groq', modelId: 'llama-3.1-8b-instant' }]);
    expect(restricted.status === 'error' && restricted.errors[0]?.field).toBe('modelId');
    const context = calculateDrafts([{ ...exampleDraft(), inputTokens: '950000', outputTokens: '60000' }]);
    expect(context.status === 'error' && context.errors[0]?.field).toBe('outputTokens');
    const period = calculateDrafts([{ ...exampleDraft(), provider: 'deepseek', modelId: 'deepseek-flash' }]);
    expect(period.status === 'error' && period.errors[0]?.field).toBe('pricingPeriod');
  });
  it('preserves other rows on edits/removal and resets an incompatible provider/model/cache', () => {
    const one = { ...exampleDraft(), cache: { ...EMPTY_CACHE, confirmed: true } };
    const two = { ...newDraft('two'), inputTokens: 'unfinished' };
    const changed = editDrafts([one, two], one.id, { provider: 'groq' });
    expect(changed[0]?.modelId).toBe('');
    expect(changed[0]?.cache).toBeUndefined();
    expect(changed[1]).toEqual(two);
    expect(removeDraft(changed, one.id)).toEqual([two]);
    expect(removeDraft([two], two.id)).toEqual([two]);
    expect(addDraft(Array.from({ length: MAX_ROWS }, (_, n) => newDraft(`row-${n}`)), 'over-limit')).toHaveLength(MAX_ROWS);
  });
  it('migrates v1 and persists unfinished v2 cache inputs without assuming confirmation', () => {
    const draft = { ...exampleDraft(), cache: { ...EMPTY_CACHE, hitRatePercent: '1e', retentionSeconds: '' } };
    expect(restoreDrafts(serializeDrafts([draft]))).toEqual({ status: 'restored', rows: [draft] });
    const legacy = exampleDraft();
    expect(restoreDrafts(JSON.stringify({ version: 1, rows: [legacy] }))).toEqual({ status: 'restored', rows: [legacy] });
    expect(restoreDrafts(JSON.stringify({ version: 2, rows: [{ ...draft, cache: { ...draft.cache, confirmed: 'yes' } }] }))).toEqual({ status: 'invalid' });
  });
  it('does not infer hits or enable optional calculations from unconfirmed inputs', () => {
    const draft = { ...exampleDraft(), modelId: 'claude-haiku-5-5', cache: { ...EMPTY_CACHE, mechanism: 'explicit' as const, hitRatePercent: '90', retentionSeconds: '300', maxReuseGapSeconds: '60' } };
    const off = calculateDrafts([draft]);
    expect(off.status === 'success' && off.totals.optimisedMonthlyCost).toBeCloseTo(0.525);
    expect(off.status === 'success' && off.totals.savings.caching).toBe(0);
    const on = calculateDrafts([{ ...draft, cache: { ...draft.cache, confirmed: true } }]);
    expect(on.status === 'success' && on.totals.optimisedMonthlyCost).toBeCloseTo(0.466125);
    expect(on.status === 'success' && on.totals.savings.meterline).toBe(0);
  });
  it('validates confirmed cache inputs against the selected provider policy', () => {
    const draft = { ...exampleDraft(), cache: { ...EMPTY_CACHE, confirmed: true, hitRatePercent: 'Infinity', retentionSeconds: '400', maxReuseGapSeconds: '401' } };
    const result = calculateDrafts([draft]);
    expect(result.status).toBe('error');
    if (result.status !== 'error') return;
    expect(result.errors.map(e => e.field)).toEqual(expect.arrayContaining(['cache.hitRatePercent', 'cache.mechanism', 'cache.retentionSeconds', 'cache.maxReuseGapSeconds']));
    expect(cacheSupport(getModel('mistral', 'mistral-small-2603')).status).toBe('unavailable');
    expect(cacheSupport(getModel('google', 'gemini-3.5-flash-lite')).status).toBe('unavailable');
  });
  it('requires explicit Groq prefix eligibility and synchronizes model-wide estimates', () => {
    const first = { ...exampleDraft(), provider: 'groq' as const, modelId: 'openai/gpt-oss-120b' };
    const second = { ...first, id: 'second' };
    let rows = updateCache([first, second], first, { mechanism: 'automatic', retentionSeconds: '7200', maxReuseGapSeconds: '60', hitRatePercent: '90', confirmed: true });
    const invalid = calculateDrafts(rows);
    expect(invalid.status === 'error' && invalid.errors[0]?.field).toBe('cache.prefixEligibilityConfirmed');
    const owner = rows[0];
    if (!owner) throw new Error('Fixture');
    rows = updateCache(rows, owner, { prefixEligibilityConfirmed: true, confirmed: true });
    expect(rows[0]?.cache).toEqual(rows[1]?.cache);
    expect(calculateDrafts(rows).status).toBe('success');
    expect(editDrafts(rows, 'second', { monthlyRequests: '3000' }).every(row => row.cache?.confirmed === false)).toBe(true);
  });
  it('blocks conflicting saved model-wide confirmations instead of choosing one silently', () => {
    const base = { ...exampleDraft(), cache: { ...EMPTY_CACHE, mechanism: 'explicit' as const, retentionSeconds: '300', maxReuseGapSeconds: '60', hitRatePercent: '90', confirmed: true } };
    const result = calculateDrafts([base, { ...base, id: 'different', cache: { ...base.cache, hitRatePercent: '50' } }]);
    expect(result.status === 'error' && result.errors.some(e => e.field === 'cache.confirmed')).toBe(true);
  });
});
