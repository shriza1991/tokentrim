// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BackendActions, leadIntent } from '../../src/components/results/backend-actions';
import { exampleDraft } from '../../src/lib/intake/draft';
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe('optional backend controls with mocked HTTP only', () => {
  it('uses strict high/low intent thresholds', () => {
    expect(leadIntent(1000.01)).toBe('high-savings'); expect(leadIntent(1000)).toBe('general'); expect(leadIntent(49.99)).toBe('price-updates'); expect(leadIntent(50)).toBe('general');
  });
  it('explains unavailable services without collecting contact or claiming a saved URL', () => {
    render(<BackendActions workloads={[exampleDraft()]} meterlineEnabled={false} monthlySavings={10} />);
    expect(screen.getByText(/Database saving and contact capture are unavailable/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save and share report' }).hasAttribute('disabled')).toBe(true);
    expect(screen.queryByRole('textbox', { name: 'Saved public URL' })).toBeNull();
  });
  it('shows a public URL only after a validated success response', async () => {
    const token = 'a'.repeat(32), user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ status: 'saved', shareId: token, url: `${window.location.origin}/report/${token}` })));
    render(<BackendActions workloads={[exampleDraft()]} meterlineEnabled={false} monthlySavings={100} available />);
    await user.click(screen.getByRole('button', { name: 'Save and share report' }));
    expect((await screen.findByRole('textbox', { name: 'Saved public URL' }) as HTMLInputElement).value).toContain(`/report/${token}`);
  });
  it('keeps email/company values on failure and requires consent before sending', async () => {
    const fetcher = vi.fn(async () => Response.json({ message: 'Service unavailable.' }, { status: 503 })); vi.stubGlobal('fetch', fetcher); const user = userEvent.setup();
    render(<BackendActions workloads={[exampleDraft()]} meterlineEnabled={false} monthlySavings={100} available />);
    fireEvent.change(screen.getByLabelText('Email (required)'), { target: { value: 'test@example.test' } });
    await user.click(screen.getByRole('button', { name: 'Save contact request' })); expect(fetcher).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('checkbox')); await user.click(screen.getByRole('button', { name: 'Save contact request' }));
    await screen.findByText('Service unavailable.'); expect((screen.getByLabelText('Email (required)') as HTMLInputElement).value).toBe('test@example.test');
  });
});
