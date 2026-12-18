// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WorkloadForm } from '../../src/components/workload-form';
import { description, fixture } from './ai-fixture';
import { normaliseExtraction } from '../../src/lib/intake/extraction';
import { exampleDraft, newDraft, serializeDrafts, STORAGE_KEY } from '../../src/lib/intake/draft';

vi.setConfig({ testTimeout: 15000 });
beforeEach(() => { localStorage.clear(); vi.spyOn(window, 'confirm').mockReturnValue(true); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const success = () => vi.stubGlobal('fetch', vi.fn(async () => Response.json({ status: 'success', data: fixture })));
async function extract() {
  success(); const user = userEvent.setup(); render(<WorkloadForm />);
  fireEvent.change(screen.getByLabelText('Your LLM usage in plain English'), { target: { value: description } });
  await user.click(screen.getByRole('button', { name: 'Extract workload' }));
  await screen.findByRole('button', { name: 'Review in form' }); return user;
}

describe('AI intake in the existing manual form', () => {
  it('stages suggestions, highlights inference and requires review before calculation', async () => {
    const user = await extract();
    expect((screen.getByLabelText('Current model') as HTMLSelectElement).value).toBe('');
    await user.click(screen.getByRole('button', { name: 'Review in form' }));
    expect(screen.getAllByText('AI-estimated').length).toBeGreaterThan(0);
    expect((screen.getByLabelText('Monthly requests') as HTMLInputElement).value).toBe('1000');
    await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    const review = screen.getByRole('checkbox', { name: 'I have reviewed all AI-extracted values and assumptions' });
    await waitFor(() => expect(document.activeElement).toBe(review));
    expect(screen.queryByRole('region', { name: 'Your estimated savings' })).toBeNull();
    await user.click(review); await user.click(screen.getByRole('button', { name: 'Calculate savings' }));
    const result = screen.getByRole('region', { name: 'Your estimated savings' }); expect(within(result).getByText('$14.00')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Average input tokens'), { target: { value: '3000' } });
    expect((review as HTMLInputElement).checked).toBe(false); expect(screen.queryByRole('region', { name: 'Your estimated savings' })).toBeNull();
    expect(screen.getByText('User-edited')).toBeTruthy();
  });
  it('does not overwrite an existing draft when replacement confirmation is declined', async () => {
    localStorage.setItem(STORAGE_KEY, serializeDrafts([exampleDraft()]));
    const user = await extract(); vi.mocked(window.confirm).mockReturnValue(false);
    await user.click(screen.getByRole('button', { name: 'Review in form' }));
    expect(screen.queryByRole('checkbox', { name: /reviewed all AI/ })).toBeNull();
    expect((screen.getByLabelText('Monthly requests') as HTMLInputElement).value).toBe('1000');
    expect(screen.getByRole('button', { name: 'Review in form' })).toBeTruthy();
  });
  it('preserves description/manual rows after API failure and still calculates with AI disabled', async () => {
    localStorage.setItem(STORAGE_KEY, serializeDrafts([exampleDraft()]));
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ status: 'error', code: 'unavailable', message: 'AI intake is not configured. Manual entry works without it.' }, { status: 503 })));
    const user = userEvent.setup(); render(<WorkloadForm />);
    fireEvent.change(screen.getByLabelText('Your LLM usage in plain English'), { target: { value: 'Keep this text' } });
    await user.click(screen.getByRole('button', { name: 'Extract workload' }));
    await screen.findByText(/AI intake is not configured/);
    expect((screen.getByLabelText('Your LLM usage in plain English') as HTMLTextAreaElement).value).toBe('Keep this text');
    await user.click(screen.getByRole('button', { name: 'Use manual entry' })); expect(document.activeElement).toBe(screen.getByLabelText('Provider'));
    await user.click(screen.getByRole('button', { name: 'Calculate savings' })); expect(screen.getByRole('region', { name: 'Your estimated savings' })).toBeTruthy();
  });
  it('protects an incomplete restored draft containing only a provider choice', async () => {
    localStorage.setItem(STORAGE_KEY, serializeDrafts([{ ...newDraft('unfinished'), provider: 'groq' }]));
    const user = await extract(); vi.mocked(window.confirm).mockReturnValue(false);
    await user.click(screen.getByRole('button', { name: 'Review in form' }));
    expect(window.confirm).toHaveBeenCalled();
    expect((screen.getByLabelText('Provider') as HTMLSelectElement).value).toBe('groq');
    expect(screen.queryByRole('checkbox', { name: /reviewed all AI/ })).toBeNull();
  });
  it('restores inference metadata but requires fresh confirmation after reload', async () => {
    const rows = normaliseExtraction(fixture, description, 'restored').map(row => ({ ...row, ai: { ...row.ai!, reviewed: true } }));
    localStorage.setItem(STORAGE_KEY, serializeDrafts(rows)); render(<WorkloadForm />);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: /reviewed all AI/ })).toBeTruthy());
    expect((screen.getByRole('checkbox', { name: /reviewed all AI/ }) as HTMLInputElement).checked).toBe(false);
    expect(screen.getAllByText('AI-estimated').length).toBeGreaterThan(0);
  });
  it('offers an example without changing manual rows and handles invalid server output', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('not JSON')));
    const user = userEvent.setup(); render(<WorkloadForm />);
    await user.click(screen.getByText('Example description', { selector: 'summary' }));
    await user.click(screen.getByRole('button', { name: 'Use example description' }));
    expect((screen.getByLabelText('Current model') as HTMLSelectElement).value).toBe('');
    await user.click(screen.getByRole('button', { name: 'Extract workload' }));
    await screen.findByText(/AI service could not be reached/);
    expect((screen.getByLabelText('Your LLM usage in plain English') as HTMLTextAreaElement).value.length).toBeGreaterThan(0);
  });
});
