// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WorkloadForm } from '../../src/components/workload-form';
import { exampleDraft, MAX_ROWS, newDraft, serializeDrafts, STORAGE_KEY } from '../../src/lib/intake/draft';

// Real user-event sequences and large forms need headroom on shared CI workers.
vi.setConfig({ testTimeout: 15000 });

beforeEach(() => { localStorage.clear(); vi.spyOn(window, 'confirm').mockReturnValue(true); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

async function mount() {
  const user = userEvent.setup();
  const rendered = render(<WorkloadForm />);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Calculate savings' }).hasAttribute('disabled')).toBe(false));
  return { user, ...rendered };
}
async function example() {
  const mounted = await mount();
  await mounted.user.click(screen.getByRole('button', { name: 'Load example workload' }));
  return mounted;
}

describe('accessible controlled workload form', () => {
  it('loads a labelled example and calculates consistent real engine totals', async () => {
    const { user } = await example();
    await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    const result = screen.getByRole('region', { name: 'Your estimated savings' });
    expect(within(result).getByText('$14.00')).toBeTruthy();
    expect(within(result).getByText('$0.52')).toBeTruthy();
    expect(within(result).getByText('$161.70')).toBeTruthy();
    expect(screen.getByText(/Meterline discount is OFF/)).toBeTruthy();
  });
  it.each(['', '-1', 'Infinity'])('preserves bad numeric text, links its inline error and focuses the field: %s', async value => {
    const { user } = await example();
    const input = screen.getByLabelText('Monthly requests') as HTMLInputElement;
    fireEvent.change(input, { target: { value } });
    await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    await waitFor(() => expect(document.activeElement).toBe(input));
    expect(input.value).toBe(value);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain(`${input.id}-error`);
    expect(document.getElementById(`${input.id}-error`)?.textContent).toContain('nonnegative safe integer');
    expect(screen.getByRole('alert').textContent).toContain('Workload 1');
  });
  it('adds/removes rows without losing existing values, and keeps errors tied to stable IDs', async () => {
    const { user } = await example();
    await user.click(screen.getByRole('button', { name: 'Add workload' }));
    const requests = screen.getAllByLabelText('Monthly requests') as HTMLInputElement[];
    expect(requests[0]?.value).toBe('1000');
    const second = requests[1];
    if (!second) throw new Error('Missing second row');
    fireEvent.change(second, { target: { value: '-2' } });
    const id = second.id;
    await user.click(screen.getByRole('button', { name: 'Remove workload 1' }));
    expect(screen.getByLabelText('Monthly requests').id).toBe(id);
    expect((screen.getByLabelText('Monthly requests') as HTMLInputElement).value).toBe('-2');
    await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    expect(document.getElementById(`${id}-error`)).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Remove workload 1' }).hasAttribute('disabled')).toBe(true);
  });
  it('restores incomplete edits after remount without writing initial defaults over them', async () => {
    const draft = { ...newDraft('saved-id'), modelId: 'missing-saved-model', monthlyRequests: '1e', inputTokens: '', cache: { mechanism: '' as const, hitRatePercent: '', retentionSeconds: '', maxReuseGapSeconds: '', confirmed: false, prefixEligibilityConfirmed: false } };
    localStorage.setItem(STORAGE_KEY, serializeDrafts([draft]));
    const { unmount } = await mount();
    expect((screen.getByLabelText('Monthly requests') as HTMLInputElement).value).toBe('1e');
    expect((screen.getByLabelText('Current model') as HTMLSelectElement).value).toBe('missing-saved-model');
    unmount();
    await mount();
    expect((screen.getByLabelText('Monthly requests') as HTMLInputElement).value).toBe('1e');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').rows[0].id).toBe('saved-id');
  });
  it('keeps corrupt storage intact until editing and stays usable when storage is unavailable', async () => {
    localStorage.setItem(STORAGE_KEY, 'broken JSON');
    const mounted = await mount();
    expect(screen.getByText(/saved draft could not be read/)).toBeTruthy();
    expect(localStorage.getItem(STORAGE_KEY)).toBe('broken JSON');
    mounted.unmount();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Blocked'); });
    await mount();
    expect(screen.getByText(/Browser storage is unavailable/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Calculate savings' }).hasAttribute('disabled')).toBe(false);
  });
  it('reports quota failures and preserves current values/results instead of crashing', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota exceeded'); });
    const { user } = await example();
    expect(screen.getByText(/Could not save the draft/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    expect(screen.getByRole('region', { name: 'Your estimated savings' })).toBeTruthy();
  });
  it('clears results on edits and resets incompatible models when provider changes', async () => {
    const { user } = await example();
    await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    await user.selectOptions(screen.getByLabelText('Provider'), 'groq');
    expect((screen.getByLabelText('Current model') as HTMLSelectElement).value).toBe('');
    expect(screen.queryByRole('region', { name: 'Your estimated savings' })).toBeNull();
    expect(within(screen.getByLabelText('Current model')).getByRole('option', { name: /Llama 3.1/ }).hasAttribute('disabled')).toBe(true);
  });
  it('requires confirmation before reset/example replacement and keeps confirmed clearing persistent', async () => {
    const { user, unmount } = await example();
    vi.mocked(window.confirm).mockReturnValue(false);
    await user.click(screen.getByRole('button', { name: 'Clear saved draft' }));
    expect((screen.getByLabelText('Monthly requests') as HTMLInputElement).value).toBe('1000');
    fireEvent.change(screen.getByLabelText('Monthly requests'), { target: { value: '77' } });
    await user.click(screen.getByRole('button', { name: 'Load example workload' }));
    expect((screen.getByLabelText('Monthly requests') as HTMLInputElement).value).toBe('77');
    vi.mocked(window.confirm).mockReturnValue(true);
    await user.click(screen.getByRole('button', { name: 'Clear saved draft' }));
    expect((screen.getByLabelText('Monthly requests') as HTMLInputElement).value).toBe('');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    unmount();
    await mount();
    expect((screen.getByLabelText('Monthly requests') as HTMLInputElement).value).toBe('');
  });
  it('enforces the maximum row count with an explained disabled action', async () => {
    localStorage.setItem(STORAGE_KEY, serializeDrafts(Array.from({ length: MAX_ROWS }, (_, index) => newDraft(`row-${index}`))));
    render(<WorkloadForm />);
    await waitFor(() => expect(screen.getByText(/Maximum of 50 workloads reached/)).toBeTruthy());
    expect(screen.getByText('Add workload', { selector: 'button' }).hasAttribute('disabled')).toBe(true);
  }, 15000);
  it('opens advanced errors, requires valid confirmed estimates, and invalidates results after assumption edits', async () => {
    const { user } = await example();
    await user.selectOptions(screen.getByLabelText('Current model'), 'claude-haiku-5-5');
    await user.click(screen.getByText('Advanced optimisation assumptions', { selector: 'summary' }));
    await user.click(screen.getByRole('checkbox', { name: /I confirm these estimates/ }));
    await user.click(screen.getByText('Advanced optimisation assumptions', { selector: 'summary' }));
    await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Cache mechanism')));
    expect(screen.getByLabelText('Cache mechanism').closest('details')?.open).toBe(true);
    expect(screen.getByLabelText('Estimated cache-hit percentage').getAttribute('aria-invalid')).toBe('true');
    await user.selectOptions(screen.getByLabelText('Cache mechanism'), 'explicit');
    fireEvent.change(screen.getByLabelText('Estimated cache-hit percentage'), { target: { value: '90' } });
    await user.selectOptions(screen.getByLabelText('Cache retention (seconds)'), '300');
    fireEvent.change(screen.getByLabelText('Maximum reuse gap (seconds)'), { target: { value: '60' } });
    expect((screen.getByRole('checkbox', { name: /I confirm these estimates/ }) as HTMLInputElement).checked).toBe(false);
    await user.click(screen.getByRole('checkbox', { name: /I confirm these estimates/ }));
    await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    expect(within(screen.getByRole('region', { name: 'Your estimated savings' })).getByText('$0.47')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Estimated cache-hit percentage'), { target: { value: '80' } });
    expect(screen.queryByRole('region', { name: 'Your estimated savings' })).toBeNull();
    expect((screen.getByRole('checkbox', { name: /I confirm these estimates/ }) as HTMLInputElement).checked).toBe(false);
  });
  it('explains unsupported caching and conservative routing without fake opt-ins', async () => {
    const { user } = await example();
    await user.selectOptions(screen.getByLabelText('Provider'), 'mistral');
    await user.selectOptions(screen.getByLabelText('Current model'), 'mistral-small-2603');
    await user.click(screen.getByText('Advanced optimisation assumptions', { selector: 'summary' }));
    expect(screen.queryByLabelText('Estimated cache-hit percentage')).toBeNull();
    expect(screen.getByText(/Cache rates\/eligibility/)).toBeTruthy();
    expect(screen.getByText('Routing is disabled.')).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: /routing/i })).toBeNull();
  });
  it('retains an already-efficient workload with zero savings and no hypothetical discount', async () => {
    localStorage.setItem(STORAGE_KEY, serializeDrafts([{ ...exampleDraft(), provider: 'openai', modelId: 'gpt-6-luna', task: 'rag-qa', repeatedPrefixPercent: '0', batchEligiblePercent: '0' }]));
    const { user } = await mount();
    await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    const region = screen.getByRole('region', { name: 'Your estimated savings' });
    expect(within(region).getAllByText('$0.70')).toHaveLength(2);
    expect(within(region).getByText('Annual savings', { selector: 'dt' }).nextElementSibling?.textContent).toBe('$0.00');
    expect(within(region).getByText(/No defensible independent saving was found/)).toBeTruthy();
  });
});
