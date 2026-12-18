import { MODEL_CATALOG } from '@/lib/pricing/catalog';
import { extractionSchema, INTAKE_FIELDS, type AIReview, type Extraction } from './ai-schema';
import { newDraft, type WorkloadDraft } from './draft';

/** Names must exactly identify a catalogue entry; families and invented IDs stay blank. */
export function normaliseExtraction(data: Extraction, description: string, idPrefix: string): WorkloadDraft[] {
  return extractionSchema.parse(data).workloads.map((workload, index) => {
    const fields = {} as AIReview['fields'];
    const values: Record<string, string> = {};
    const warnings: string[] = [];
    for (const name of INTAKE_FIELDS) {
      const source = workload[name];
      const missing = source.value === null || source.status === 'missing';
      const explicit = source.status === 'explicit' && Boolean(source.evidence?.trim()) && description.toLowerCase().includes(source.evidence!.trim().toLowerCase());
      values[name] = missing ? '' : String(source.value);
      fields[name] = { status: missing ? 'missing' : explicit ? 'explicit' : 'inferred', note: missing ? 'Not known. Enter or choose a value.' : explicit ? 'AI read this from your description; verify its interpretation.' : 'AI estimate, not measured. Review or replace it.' };
    }
    const named = values.modelId?.toLowerCase();
    const matches = MODEL_CATALOG.filter(model => (!values.provider || model.provider === values.provider) && (model.modelId.toLowerCase() === named || model.displayName.toLowerCase() === named));
    const match = matches.length === 1 ? matches[0] : undefined;
    // Even a real model must actually be named by the user, never guessed from a family.
    if (!match || ![match.modelId, match.displayName].some(name => description.toLowerCase().includes(name.toLowerCase())) || fields.modelId.status !== 'explicit') {
      values.modelId = ''; fields.modelId = { status: 'missing', note: 'No exact, explicit catalogue match. Select the actual model.' };
      warnings.push('Model family names and unknown models are not mapped to a newer or cheaper model. Choose the exact API model.');
    } else {
      values.modelId = match.modelId;
      if (!values.provider) { values.provider = match.provider; fields.provider = { status: 'inferred', note: 'Host inferred from the exact catalogue match; confirm the API host you pay.' }; }
      if (match.status !== 'available' || match.pricing.status !== 'verified') warnings.push('This model is restricted or unpriced. Manual validation will require another model.');
    }
    if (Object.values(fields).some(field => field.status === 'missing')) warnings.push('Missing values remain blank. Complete required fields before calculating.');
    if (Object.values(fields).some(field => field.status === 'inferred')) warnings.push('Inferred quantities and task/quality choices are estimates, not usage measurements.');
    // Parsing a second time validates every enum/numeric input before constructing the draft.
    return { ...newDraft(`${idPrefix}-${index + 1}`), ...values, ai: { fields, warnings, reviewed: false } } as WorkloadDraft;
  });
}
