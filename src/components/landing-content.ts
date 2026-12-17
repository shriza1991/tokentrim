export const FAQS = [
  { question: 'Is TokenTrim free?', answer: 'Yes. This prototype and its interactive sample are free to explore, with no login required. Personal workload intake is coming next.' },
  { question: 'Is my data stored?', answer: 'This demo uses sample data. Production report storage, accounts and lead capture are not implemented. Personal workload entry and its retention policies are future work; do not enter sensitive information into the prototype.' },
  { question: 'How accurate is this?', answer: 'The arithmetic uses published token prices and explicit assumptions. Actual invoices can differ because of tokenization, reasoning tokens, cache hits, eligibility and additional fees. Pricing is a dated snapshot, not a live feed.' },
  { question: 'Do I need an API key?', answer: 'No API key is needed to explore the sample. Example calculations use the local deterministic engine and do not call a model provider.' },
  { question: 'Can I trust the model recommendations?', answer: 'Alternatives must meet a task-specific evidence threshold and have usable pricing. Evidence is incomplete for some tasks, so the engine can return no defensible alternative. Equal token counts do not guarantee equal quality; validate any change on your own workload.' },
  { question: 'What does “Powered by Meterline” mean?', answer: 'TokenTrim is being built as a Meterline lead-generation product for an assignment. The optional 20% committed-capacity discount is an assignment assumption, not a verified commercial quote. No purchase or commitment is made here.' },
] as const;
