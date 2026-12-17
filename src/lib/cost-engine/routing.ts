import type { Model } from '../../types/models';
import { meetsQuality } from '../pricing/quality-tiers';
import { baseForModel, unavailable } from './base-cost';
import type { EngineOptions, Outcome, Traffic, WorkloadLine } from './types';

export const DEFAULT_ROUTING_SCENARIO = { name: 'validated-easy-70-existing-30', easyRequestPercent: 70 } as const;
/** A scenario, not an assertion that 70% of a real workload is easy. */
export function routingTraffic(line: WorkloadLine, current: Model, candidate: Model, options: EngineOptions = {}): Outcome<readonly Traffic[]> {
  const assumption = options.routing;
  if (line.task !== 'classification-extraction') return unavailable('No defensible default easy-request classifier for this task.');
  if (!assumption || assumption.classifier !== 'validated-fixed-schema' || !assumption.justification.trim()) return unavailable('Routing needs an opt-in validated fixed-schema classifier and workload justification.');
  const share = assumption.easyRequestPercent ?? DEFAULT_ROUTING_SCENARIO.easyRequestPercent;
  if (!Number.isFinite(share) || share <= 0 || share >= 100) return unavailable('Routing split must be strictly between 0 and 100.');
  if (!meetsQuality(current, line.task, line.qualityRequirement)) return unavailable('Original fallback model lacks confident task-quality eligibility for a new routing strategy.');
  if (candidate.key === current.key || candidate.category !== 'compact' || !meetsQuality(candidate, line.task, line.qualityRequirement)) return unavailable('Small route target must independently meet the original task/quality floor.');
  const fallback = baseForModel(current, line, line.monthlyRequests, options);
  if (fallback.status === 'unavailable') return fallback;
  const eligible = baseForModel(candidate, line, line.monthlyRequests, options);
  if (eligible.status === 'unavailable') return eligible;
  const easy = line.monthlyRequests * (share / 100);
  return { status: 'success', value: [{ model: candidate, requests: easy }, { model: current, requests: line.monthlyRequests - easy }] };
}
