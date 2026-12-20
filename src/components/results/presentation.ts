import type { Provider, QualityRequirement, Task } from '@/types/models';

export const providerNames: Record<Provider, string> = { openai: 'OpenAI', anthropic: 'Anthropic', google: 'Google Gemini', mistral: 'Mistral', deepseek: 'DeepSeek', groq: 'Groq' };
export const taskNames: Record<Task, string> = { chat: 'Chat', 'classification-extraction': 'Classification / extraction', summarisation: 'Summarisation', 'code-generation': 'Code generation', 'rag-qa': 'RAG / Q&A', agentic: 'Agentic / multi-step' };
export const qualityNames: Record<QualityRequirement, string> = { 'must-stay-frontier': 'Must stay frontier', 'good-enough': 'Good enough is fine', 'cheapest-that-works': 'Cheapest that works' };

/** Presentation only: never rounds an engine input or hides a nonzero sub-cent value. */
export function usd(value: number): string {
  const absolute = Math.abs(value);
  if (absolute > 0 && absolute < 1e-8) return `${value < 0 ? '-' : ''}$${absolute.toExponential(3)}`;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: absolute > 0 && absolute < 0.01 ? 8 : 2 }).format(value);
}
export const signedUsd = (value: number) => `${value > 0 ? '+' : ''}${usd(value)}`;
export function percent(value: number): string {
  if (value !== 0 && Math.abs(value) < 0.1) return `${value < 0 ? '-' : ''}<0.1%`;
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(value)}%`;
}
export const count = (value: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);
export const readableReason = (value: string) => value.replace(/\bdowngrade\b/g, 'replacement');
