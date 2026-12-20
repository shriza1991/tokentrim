'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { z } from 'zod';
import type { WorkloadDraft } from '@/lib/intake/draft';
import { reportPayload } from '@/lib/backend/client-payload';
import { deliveryStatusSchema, leadRequestSchema, shareIdSchema } from '@/lib/backend/contracts';

export function leadIntent(savings: number) { return savings > 1000 ? 'high-savings' : savings < 50 ? 'price-updates' : 'general'; }
export function BackendActions({ workloads, meterlineEnabled, monthlySavings, available = false }: { readonly workloads: readonly WorkloadDraft[]; readonly meterlineEnabled: boolean; readonly monthlySavings: number; readonly available?: boolean }) {
  const [saved, setSaved] = useState<{ url: string; shareId: string } | null>(null);
  const [reportNote, setReportNote] = useState('No report has been saved.');
  const [leadNote, setLeadNote] = useState('Contact details are optional and separate from public reports.');
  const [saving, setSaving] = useState(false), [submitting, setSubmitting] = useState(false);
  const [email, setEmail] = useState(''), [company, setCompany] = useState(''), [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submissionId = useRef(''), epoch = useRef(0), requests = useRef(new Set<AbortController>()), form = useRef<HTMLFormElement>(null);
  const intent = leadIntent(monthlySavings);
  useEffect(() => {
    epoch.current++; setSaved(null); setReportNote('No report has been saved for this estimate.');
    setSaving(false); setSubmitting(false); submissionId.current = '';
    requests.current.forEach(controller => controller.abort()); requests.current.clear();
    return () => { epoch.current++; requests.current.forEach(controller => controller.abort()); requests.current.clear(); };
  }, [workloads, meterlineEnabled]);
  useEffect(() => { form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [errors]);
  async function post(url: string, body: unknown) {
    const controller = new AbortController(); requests.current.add(controller);
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal });
      let data: unknown;
      try { data = await response.json(); } catch { throw new Error('The response could not be read. Saving could not be confirmed; your local results are unchanged.'); }
      if (!response.ok) throw new Error(typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string' && data.message.length <= 300 ? data.message : 'The request could not be confirmed. Please try again.');
      return data;
    } catch (error) {
      if (controller.signal.aborted) throw new Error('The request timed out. Saving could not be confirmed. Retry without editing to avoid duplicates.', { cause: error });
      throw error;
    } finally { clearTimeout(timer); requests.current.delete(controller); }
  }
  async function save() {
    if (!available || saving) return;
    const version = epoch.current; setSaving(true); setReportNote('Saving a server-recomputed snapshot…');
    try {
      const parsed = z.object({ status: z.literal('saved'), shareId: shareIdSchema, url: z.url() }).safeParse(await post('/api/reports', reportPayload(workloads, meterlineEnabled)));
      if (!parsed.success) throw new Error('A saved report could not be confirmed. Your local results are unchanged.');
      const data = parsed.data;
      const url = new URL(data.url);
      if (url.origin !== window.location.origin || url.pathname !== `/report/${data.shareId}`) throw new Error('The saved report URL could not be verified.');
      if (version === epoch.current) { setSaved(data); setReportNote('Report saved. Anyone with this URL can view the public snapshot for up to 30 days.'); }
    } catch (error) { if (version === epoch.current) setReportNote(error instanceof Error ? error.message : 'Report saving could not be confirmed.'); }
    finally { if (version === epoch.current) setSaving(false); }
  }
  function edit(change: () => void) { change(); submissionId.current = ''; setErrors({}); setLeadNote('Edits are not saved until you submit with consent.'); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!available || submitting) return;
    submissionId.current ||= crypto.randomUUID();
    const payload = { submissionId: submissionId.current, email, company, consent, intent, ...(saved ? { reportShareId: saved.shareId } : {}) };
    const parsed = leadRequestSchema.safeParse(payload);
    if (!parsed.success) {
      const messages: Record<string, string> = {};
      for (const issue of parsed.error.issues) messages[String(issue.path[0])] = issue.path[0] === 'email' ? 'Enter a valid email address.' : issue.path[0] === 'company' ? 'Use at most 160 characters.' : 'Explicit consent is required.';
      setErrors(messages); return;
    }
    const version = epoch.current; setSubmitting(true); setLeadNote('Saving your details…');
    try {
      const response = z.object({ status: z.literal('saved'), emailStatus: deliveryStatusSchema }).safeParse(await post('/api/leads', parsed.data));
      if (!response.success) throw new Error('The submission status could not be confirmed. Retry without editing to avoid duplicates.');
      const reply = response.data;
      if (version === epoch.current) setLeadNote(reply.emailStatus === 'accepted' ? 'Your details were saved. The email provider accepted the acknowledgement; inbox delivery is not confirmed.' : reply.emailStatus === 'not-configured' ? 'Your details were saved. Email is not configured, so no email was sent.' : reply.emailStatus === 'failed' ? 'Your details were saved, but email sending failed.' : 'Your details were saved. Email delivery is pending or could not be confirmed.');
    } catch (error) { if (version === epoch.current) setLeadNote(error instanceof Error ? error.message : 'Submission could not be confirmed. Retry without editing to avoid duplicates.'); }
    finally { if (version === epoch.current) setSubmitting(false); }
  }
  return <section className="surface backend-actions" aria-labelledby="save-contact-title"><h3 id="save-contact-title">Save, share or get in touch</h3>
    {!available && <p className="intake-warning">Database saving and contact capture are unavailable until the backend is configured and verified. Your complete local results remain usable.</p>}
    <p>Saving publishes a numeric workload/result snapshot for anyone with the link. Email, company, raw AI descriptions and IP addresses are excluded. No report exists until saving succeeds.</p>
    <p className="field-help">The server recomputes all figures. Inputs and cache hits remain user estimates; AI-review flags, routing and measured-prefix claims are never trusted. Unsupported cache estimates may be omitted, so the saved snapshot may differ.</p>
    <button type="button" className="button button-secondary" disabled={!available || saving} onClick={() => void save()}>{saving ? 'Saving report…' : 'Save and share report'}</button><p role="status">{reportNote}</p>
    {saved && <div className="saved-report"><label htmlFor="public-report-url">Saved public URL</label><input id="public-report-url" value={saved.url} readOnly /><a href={saved.url}>Open saved report</a><button type="button" className="button button-secondary" onClick={async () => { try { await navigator.clipboard.writeText(saved.url); setReportNote('Saved report URL copied.'); } catch { setReportNote('Copy the URL manually; clipboard access is unavailable.'); } }}>Copy report URL</button></div>}
    <form ref={form} noValidate onSubmit={event => void submit(event)} aria-label="Optional contact request">
      <h4>{intent === 'high-savings' ? 'Request a Meterline consultation' : intent === 'price-updates' ? 'Record interest in future pricing updates' : 'Optional report acknowledgement'}</h4>
      <p>{intent === 'high-savings' ? 'Request follow-up about your estimate. This is not a guaranteed discount or a purchase.' : intent === 'price-updates' ? 'We can store your opt-in interest. Recurring price alerts are not operating; this is not an active subscription.' : 'Leave contact details for an acknowledgement. Save a report first if you want its public URL included.'}</p>
      <p>Intent: {intent}. {saved ? 'The saved public report will be linked.' : 'No report is linked; submitting does not automatically publish your workloads.'}</p>
      <fieldset disabled={!available || submitting} className="lead-fields"><legend>Optional contact details</legend>
        <label htmlFor="lead-email">Email (required)</label><input id="lead-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={event => edit(() => setEmail(event.target.value))} aria-invalid={Boolean(errors.email)} aria-describedby="lead-email-error" /><p id="lead-email-error" className="field-error">{errors.email}</p>
        <label htmlFor="lead-company">Company (optional)</label><input id="lead-company" autoComplete="organization" maxLength={160} value={company} onChange={event => edit(() => setCompany(event.target.value))} aria-invalid={Boolean(errors.company)} aria-describedby="lead-company-error" /><p id="lead-company-error" className="field-error">{errors.company}</p>
        <label className="meterline-control"><input type="checkbox" checked={consent} onChange={event => edit(() => setConsent(event.target.checked))} aria-invalid={Boolean(errors.consent)} aria-describedby="lead-consent-help lead-consent-error" /><span>I consent to storing these contact details and receiving an acknowledgement and follow-up about this request.</span></label>
        <p id="lead-consent-help" className="field-help">Contact data stays separate from public reports. This does not enrol you in an operating recurring alert service.</p><p id="lead-consent-error" className="field-error">{errors.consent}</p>
        <button className="button button-primary" type="submit">{submitting ? 'Submitting…' : intent === 'high-savings' ? 'Request consultation' : intent === 'price-updates' ? 'Save pricing-update interest' : 'Save contact request'}</button>
      </fieldset><p role="status">{leadNote}</p>
    </form>
  </section>;
}
