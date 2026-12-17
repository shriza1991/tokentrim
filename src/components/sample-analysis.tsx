'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { analyseSample, DEFAULT_SAMPLE_SETTINGS, formatUsd, SAMPLE_LABEL, sampleWorkload, type SampleId } from '@/lib/demo/sample-analysis';
import { CATALOGUE_DATE } from '@/lib/pricing/catalog';

export function SampleAnalysis() {
  const [sample, setSample] = useState<SampleId>('classification');
  const [settings, setSettings] = useState(DEFAULT_SAMPLE_SETTINGS);
  const calculation = analyseSample(sample, settings);
  const workload = sampleWorkload(sample, settings);
  const result = calculation.status === 'success' ? calculation.lines[0] : undefined;
  const canUseLevers = sample === 'classification';
  const levers = result ? [
    { label: 'Model right-sizing', amount: result.savings.modelSelectionOrRouting },
    { label: 'Prompt caching', amount: result.savings.caching },
    { label: 'Batch processing', amount: result.savings.batch },
    ...(settings.meterline ? [{ label: 'Meterline assumption', amount: result.savings.meterline }] : []),
  ] : [];

  return <section id="example" className="example-section" aria-labelledby="example-title">
    <div className="example-intro"><h2 id="example-title">A clearer bill, line by line.</h2><p>Change the sample. Follow the maths.</p></div>
    <div className="analysis-card surface">
      <div className="analysis-topbar"><span className="example-label">{SAMPLE_LABEL}</span><span className="snapshot-label">USD · snapshot {CATALOGUE_DATE}</span></div>
      <div className="analysis-layout">
        <div className="sample-inputs"><div className="panel-title"><SlidersHorizontal size={16} aria-hidden="true" /><h3>Sample workload</h3></div>
          <div className="sample-picker" role="group" aria-label="Choose a sample workload">
            <button type="button" aria-pressed={sample === 'classification'} onClick={() => setSample('classification')}>Classification</button>
            <button type="button" aria-pressed={sample === 'rag'} onClick={() => setSample('rag')}>Grounded Q&A</button>
          </div>
          <div className="current-model"><span className="small-label">CURRENT MODEL</span><strong>{result?.originalModel.displayName ?? workload.modelId}</strong><span>Anthropic direct API</span></div>
          <dl className="workload-facts"><div><dt>Requests / month</dt><dd>{workload.monthlyRequests.toLocaleString('en-US')}</dd></div><div><dt>Input tokens / request</dt><dd>{workload.inputTokens.toLocaleString('en-US')}</dd></div><div><dt>Output tokens / request</dt><dd>{workload.outputTokens.toLocaleString('en-US')}</dd></div><div><dt>Quality requirement</dt><dd>Cheapest that works</dd></div></dl>
          <div className="sample-controls"><p className="small-label">EXPLORE THE LEVERS</p>
            <label className={`check-control ${!canUseLevers ? 'control-disabled' : ''}`}><input type="checkbox" checked={canUseLevers && settings.caching} disabled={!canUseLevers} onChange={event => setSettings({ ...settings, caching: event.target.checked })} /><span><strong>Prompt caching</strong><small>50% repeated prefix · 90% assumed hits</small></span></label>
            <label className={`check-control ${!canUseLevers ? 'control-disabled' : ''}`}><input type="checkbox" checked={canUseLevers && settings.batch} disabled={!canUseLevers} onChange={event => setSettings({ ...settings, batch: event.target.checked })} /><span><strong>Batch processing</strong><small>50% of requests eligible for async work</small></span></label>
          </div>
          <p className="sample-note">{canUseLevers ? 'Basic, fixed-label extraction. Model quality still needs validation on your actual task.' : 'No repeated prefix or batch-eligible traffic assumed. No confident RAG model alternative is known.'}</p>
        </div>
        <div className="sample-results">
          {!result ? <div role="alert" className="sample-error"><h3>This sample cannot be priced.</h3><p>The catalogue does not provide an eligible estimate. No savings have been assumed.</p></div> : <>
            <div className="result-heading"><span className="small-label">MONTHLY ESTIMATE</span>{result.savings.independent > 0 ? <span className="savings-badge"><Check size={13} aria-hidden="true" />{result.independentSavingsPercent.toFixed(1)}% lower before Meterline</span> : <span className="neutral-badge">Original configuration retained</span>}</div>
            <div aria-live="polite" aria-atomic="true" className="result-summary">
              <dl className="spend-comparison"><div><dt>Current / month</dt><dd>{formatUsd(result.baselineMonthlyCost)}</dd></div><div className="optimised-spend"><dt>{settings.meterline ? 'With Meterline / month' : 'Optimised / month'}</dt><dd>{formatUsd(settings.meterline ? result.finalMonthlyCost : result.optimisedMonthlyCost)}</dd></div></dl>
              <div className="annual-savings"><span>Estimated annual savings</span><strong>{formatUsd(result.annualSavings)}</strong></div>
              <p className="estimate-caption">{settings.meterline ? 'Includes the assignment’s assumed 20% Meterline discount.' : 'Before the optional Meterline assumption.'} Equal token counts are an estimation assumption.</p>
            </div>
            <div className="proposed-model"><span className="small-label">{result.strategy.kind === 'original' ? 'RETAIN MODEL' : 'ELIGIBLE MODEL'}</span><strong>{result.recommendedModels.map(model => model.displayName).join(' + ')}</strong></div>
            <div className="lever-breakdown"><h3>Where the difference comes from</h3><ul>{levers.map(lever => <li key={lever.label}><div className="lever-row"><span>{lever.label}</span><strong>{lever.amount === 0 ? '' : lever.amount < 0 ? '+' : '−'}{formatUsd(Math.abs(lever.amount))}<span className="sr-only"> per month</span></strong></div><div className="lever-track" aria-hidden="true"><span style={{ width: `${result.baselineMonthlyCost > 0 ? Math.max(0, lever.amount) / result.baselineMonthlyCost * 100 : 0}%` }} /></div></li>)}</ul></div>
            {result.savings.independent === 0 && <p className="no-savings-note">No defensible independent saving for this sample. We keep the original configuration.</p>}
            <label className="meterline-control"><input type="checkbox" checked={settings.meterline} onChange={event => setSettings({ ...settings, meterline: event.target.checked })} /><span>Include Meterline’s assumed 20% discount<small>Assignment assumption, not a verified commercial quote.</small></span></label>
          </>}
        </div>
      </div>
      <details className="sample-assumptions"><summary>Sources, assumptions & limitations<ChevronDown size={16} aria-hidden="true" /></summary><div>
        <p>This sample runs the same deterministic cost engine as the library. Prices are a dated snapshot. Identical estimated input/output counts are held across models; that does not guarantee equivalent answers.</p>
        {canUseLevers && <p>When caching is enabled: 1,000 repeated-prefix tokens, 90% assumed cache hits, five-minute retention and a reuse gap of at most one minute. Cache writes and cold starts are charged. Batch is limited to the declared 50% share, with separate cache pools.</p>}
        <p>RAG quality remains uncertain. Tools, retries, regional surcharges and multimodal charges are excluded. This prototype does not save or share a report.</p>
        <Link href="/sources">Published pricing sources</Link><Link href="/methodology">Quality methodology</Link>
      </div></details>
    </div>
  </section>;
}
