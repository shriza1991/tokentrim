# Unit economics

**Fictional business scenario, not financial performance.** Meterline is the
assignment's fictional capacity/gateway company. It has no verified contracts,
margins, customer acquisition or revenue here. All commercial quantities below
are explicit planning assumptions. The UI's hypothetical 20% customer discount is
not Meterline's margin and is never treated as revenue.

## Customer value and operating assumptions

Assume a converted customer pays a $500/month gateway/platform fee, or $6,000
annual recurring net fee revenue. Provider-capacity pass-through is excluded from
ARR; a real contract/accounting review must establish actual revenue recognition.
At an assumed 70% fee gross margin, contribution is $350/month or $4,200/year.
A 24-paid-month contribution horizon gives $8,400 undiscounted gross profit, before
sales/support costs and taxes. This is a finite valuation horizon, not an observed
lifetime or a churn-derived LTV. Neither retention nor willingness to pay is known.
At $1,000 independently estimated monthly saving, a $500 fee would leave $500
before migration/evaluation costs; actual conversion requires demonstrated value.

Assume $70/month for the diagnostic: $20 Vercel allocation, $25 Supabase allocation
and $25 contingency for usage, observability, domains and eventual email. These
are budget allocations, not the deployed account's invoice or selected plans.
[Vercel pricing](https://vercel.com/pricing), [Supabase pricing](https://supabase.com/pricing)
and [Resend pricing](https://resend.com/pricing) were consulted December 21; plan
eligibility, changing promotions and overages need separate review. Supabase lists
Pro from $25/month; free-project limits are not production capacity guarantees.
No actual hosting bill was inspected. Production AI and email calls remain OFF;
future paid AI at the full $5 rolling-day cap would allow up to $155 over 31 days,
in addition to platform costs. That ceiling is not expected spend or tokens/report.

## Acquisition costs and break-even

Use the four channel targets in [GTM.md](GTM.md), value planned labour at $40/hour,
and assume 8% of completed reports book a call and 25% of calls become paying
customers: joint conversion is 2%. Expected fractional customers are model outputs,
not people claimed to have converted.

| Channel | Analyses | Labour cost | Expected customers | Labour CAC |
| --- | ---: | ---: | ---: | ---: |
| Show HN | 40 | $240 | 0.8 | $300 |
| Communities | 25 | $200 | 0.5 | $400 |
| Direct invitations | 20 | $200 | 0.4 | $500 |
| Hypothetical Meterline channel | 15 | $120 | 0.3 | $400 |
| Total | 100 | $760 | 2.0 | $380 |

Cash advertising is zero; acquisition is not costless. Adding the $70 tool budget
gives first-cohort CAC `(760 + 70) / 2 = $415`. Gross-profit payback is
`415 / 350 = 1.19 months`. At $8.30 acquisition/tool cost per report, joint
report-to-customer conversion must exceed `8.30 / 4,200 = 0.198%` for a twelve-month
gross-profit payback, ignoring additional sales cost. If only 2% book and 10% close,
joint conversion is 0.2%, CAC becomes $4,150 and payback 11.86 months. That sensitivity
is more useful than treating the optimistic $415 as established. Missing interview,
sales and retention evidence is the largest uncertainty.

## What $1M ARR in eighteen months would require

At $6,000 annual net fees, at least 167 active customers yield $1,002,000 ARR.
Start with the modelled two month-one customers. If months 2–18 each add twelve
customers and monthly logo churn is 2%, month-18 active accounts are
`2 × 0.98^17 + 12 × (1 − 0.98^17) / 0.02 ≈ 175.8`, or approximately $1.055M ARR.
At the assumed funnel, twelve wins require 600 completed reports and 48 booked
calls every month. That is six times the initial activation target, sustained with
sales capacity, a real paid product, preserved quality and enough gross margin.
Those conditions are unvalidated; the free calculator alone does not create ARR.
