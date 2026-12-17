import type { Metadata } from 'next';
import { SiteFooter, SiteHeader } from '@/components/site-shell';
import { Container, Surface } from '@/components/ui';
import { CATALOGUE_DATE, MODEL_CATALOG, PRICING_SOURCE_URLS } from '@/lib/pricing/catalog';
import { PROVIDERS } from '@/types/models';

export const metadata: Metadata = { title: 'Published pricing sources', description: 'Official pricing references, snapshot dates and known limitations for the TokenTrim model catalogue.' };
const labels = { openai: 'OpenAI', anthropic: 'Anthropic', google: 'Google Gemini', mistral: 'Mistral', deepseek: 'DeepSeek', groq: 'Groq' };

export default function SourcesPage() {
  return <><SiteHeader /><main id="main-content" className="utility-main"><Container>
    <p className="eyebrow">PUBLISHED PRICES, TRACEABLE ESTIMATES</p><h1>Every price has a source.</h1>
    <p className="utility-description">Catalogue snapshot verified <time dateTime={CATALOGUE_DATE}>17 December 2026</time>. These are global text-token prices, not a live feed or a complete invoice estimate. Read the provider’s current documentation before making a purchasing decision.</p>
    <div className="source-list">{PROVIDERS.map(provider => <Surface key={provider}><article><h2>{labels[provider]}</h2><p>{MODEL_CATALOG.filter(model => model.provider === provider).length} catalogue entries · verified {CATALOGUE_DATE}</p><a href={PRICING_SOURCE_URLS[provider]}>Official {labels[provider]} pricing</a></article></Surface>)}</div>
    <Surface className="utility-panel"><h2>What the headline rate does not tell you</h2><ul><li>Cache minimums, write charges, retention and batch stacking differ by provider.</li><li>OpenAI requests above 272,000 input tokens are blocked while conflicting long-context rates remain unresolved.</li><li>Some enterprise models require a sales quote. Unverified caching is excluded.</li><li>Gemini 4 snapshot rates expire on 12 January 2027. Tools, multimodal, regional and premium charges are excluded.</li></ul><a className="button button-secondary" href="https://github.com/shriza1991/tokentrim/blob/main/PRICING_SOURCES.md">Full pricing source ledger</a></Surface>
  </Container></main><SiteFooter /></>;
}
