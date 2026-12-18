import { type Extraction } from '../../src/lib/intake/ai-schema';

export const description = 'We use claude-sonnet-5-5 on anthropic for 1000 classifications monthly with 2000 input and 1000 output tokens. Cheapest that works, 0 percent repeated prefix and 0 percent batch.';
export const fixture: Extraction = { workloads: [{
  provider: { value: 'anthropic', status: 'explicit', evidence: 'anthropic' },
  modelId: { value: 'claude-sonnet-5-5', status: 'explicit', evidence: 'claude-sonnet-5-5' },
  monthlyRequests: { value: 1000, status: 'explicit', evidence: '1000 classifications monthly' },
  inputTokens: { value: 2000, status: 'explicit', evidence: '2000 input' },
  outputTokens: { value: 1000, status: 'explicit', evidence: '1000 output' },
  task: { value: 'classification-extraction', status: 'inferred', evidence: 'classifications' },
  qualityRequirement: { value: 'cheapest-that-works', status: 'explicit', evidence: 'Cheapest that works' },
  repeatedPrefixPercent: { value: 0, status: 'explicit', evidence: '0 percent repeated prefix' },
  batchEligiblePercent: { value: 0, status: 'explicit', evidence: '0 percent batch' },
  pricingPeriod: { value: null, status: 'missing', evidence: null },
}] };
export const providerResponse = (data: unknown = fixture) => ({ status: 'completed', usage: { input_tokens: 1000, output_tokens: 600 }, output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(data) }] }] });
