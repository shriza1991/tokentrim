import { TASKS, type Model, type Placement, type QualityRequirement, type QualityTier, type Task } from '../../types/models';
import type { Source } from './types';

export const VERIFIED_ON = '2026-12-17';
export const source = (url: string): Source => ({ url, verifiedOn: VERIFIED_ON });
export const uncertain: Placement = {
  tier: 'uncertain', evidence: 'insufficient', sources: [],
  rationale: 'No reliable evidence for this task and deployment was verified. Excluded from eligibility.',
};
export function placements(overrides: Partial<Record<Task, Placement>> = {}): Readonly<Record<Task, Placement>> {
  return Object.fromEntries(TASKS.map(task => [task, overrides[task] ?? uncertain])) as Record<Task, Placement>;
}
export function placement(tier: Exclude<QualityTier, 'uncertain'>, url: string, rationale: string, evidence: Placement['evidence'] = 'provider-documentation'): Placement {
  return { tier, evidence, sources: [source(url)], rationale };
}
export function meetsQuality(model: Model, task: Task, requirement: QualityRequirement): boolean {
  const entry = model.quality[task];
  if (entry.tier === 'uncertain' || entry.evidence === 'insufficient') return false;
  if (requirement === 'must-stay-frontier') return entry.tier === 'frontier' && entry.evidence === 'benchmark';
  if (requirement === 'good-enough') return entry.tier === 'capable' || entry.tier === 'frontier';
  return true;
}
