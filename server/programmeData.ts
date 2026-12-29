// ---------------------------------------------------------------------------
// Part XXII Seeded Programme Reference Data (Parts XXI–XXII)
// Every value carries source section, scope, and status. Nothing is APPROVED
// solely because it appears here.
// ---------------------------------------------------------------------------

export interface Component1SeedIndicator {
  id: string;
  indicator: string;
  year_1_pct: number;
  year_2_pct: number;
  year_3_status: 'YEAR_3_PENDING';
  baseline_status: 'BASELINE_PENDING';
  sri_domain: string | null;
  flag?: string;
  source_ref: string;
  status: 'PROPOSED_PENDING_APPROVAL';
}

export const COMPONENT_1_INDICATORS: Component1SeedIndicator[] = [
  { id: 'C1-IND-01', indicator: 'Increased self-reliance index score', year_1_pct: 30, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: 'All 12', source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-02', indicator: 'Generating income through self or wage employment', year_1_pct: 10, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: 'Domain 7', source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-03', indicator: 'Increased monthly income', year_1_pct: 10, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-04', indicator: 'Work as primary means of meeting basic needs', year_1_pct: 10, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: 'Domain 8', source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-05', indicator: 'Savings covering one month of expenses', year_1_pct: 10, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: 'Domain 11', source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-06', indicator: 'Participating in savings and loan groups (at least 4 meetings)', year_1_pct: 75, year_2_pct: 60, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, flag: 'Year II (60%) < Year I (75%) — confirm with MEAL', source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-07', indicator: 'Member engaged in market-based skills and business training', year_1_pct: 50, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-08', indicator: 'Trainees using the skill for income', year_1_pct: 0, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-09', indicator: 'Start-up grant or private-sector job', year_1_pct: 5, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-10', indicator: 'Improved safety and wellbeing', year_1_pct: 25, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-11', indicator: 'Increased confidence and self-esteem', year_1_pct: 25, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-12', indicator: 'Eligible participants receiving consumption support', year_1_pct: 75, year_2_pct: 80, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-13', indicator: '2 to 3 full meals consistently in the past month', year_1_pct: 60, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: 'Domain 2', source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-14', indicator: 'Eligible participants receiving emergency cash', year_1_pct: 25, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-15', indicator: 'All school-aged children (6 to 15) attending', year_1_pct: 60, year_2_pct: 80, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: 'Domain 3', source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-16', indicator: 'Access to information materials on services', year_1_pct: 60, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-17', indicator: 'Protection violations referred and assisted', year_1_pct: 25, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, flag: 'Review whether 25% Y1 referral target for reported violations is intended (should be 100%?)', source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-18', indicator: 'Feeling safe enough to pursue opportunities', year_1_pct: 25, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: 'Domain 6', source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-19', indicator: 'Fortnightly mentoring visits received', year_1_pct: 80, year_2_pct: 90, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-20', indicator: 'Engaged in social cohesion activities', year_1_pct: 50, year_2_pct: 80, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: null, source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-21', indicator: 'Living in permanent shelter', year_1_pct: 20, year_2_pct: 50, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: 'Domain 1A', source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C1-IND-22', indicator: 'Paid rent consistently over three months', year_1_pct: 50, year_2_pct: 75, year_3_status: 'YEAR_3_PENDING', baseline_status: 'BASELINE_PENDING', sri_domain: 'Domain 1B', source_ref: 'Part XXII §37', status: 'PROPOSED_PENDING_APPROVAL' },
];

export interface Component2SeedTarget {
  id: string;
  item: string;
  target: string;
  flag?: string;
  source_ref: string;
  status: 'PROPOSED_PENDING_APPROVAL' | 'DISPUTED';
}

export const COMPONENT_2_TARGETS: Component2SeedTarget[] = [
  { id: 'C2-TGT-01', item: 'Average monthly household income', target: '30% increase from baseline', flag: 'Source matrix also shows 80% beside 30% target — M&E decision needed', source_ref: 'Part XXII §38', status: 'DISPUTED' },
  { id: 'C2-TGT-02', item: 'Households with at least two income sources', target: '70%', source_ref: 'Part XXII §38', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C2-TGT-03', item: 'Rightsholders reporting better ability to meet basic needs', target: '80%', source_ref: 'Part XXII §38', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C2-TGT-04', item: 'Women trained in entrepreneurship, finance and savings', target: '750 (15 rounds × 3 days)', source_ref: 'Part XXII §38', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C2-TGT-05', item: 'New WEEGs and members', target: '38 groups, 750 women (60% IDP / 40% host)', source_ref: 'Part XXII §38', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C2-TGT-06', item: 'Existing groups and members strengthened', target: '32 or 34 groups, 550 women (65% IDP / 35% host)', flag: 'Disputed group count (32 vs 34) — REC-S36-01', source_ref: 'Part XXII §38', status: 'DISPUTED' },
  { id: 'C2-TGT-07', item: 'Youth in dry waste management, with tractors', target: '30 youth', flag: 'Narrative 1,320 vs sum 1,330 — REC-S36-05', source_ref: 'Part XXII §38', status: 'DISPUTED' },
  { id: 'C2-TGT-08', item: 'Adolescents trained on SRHR and gender equality', target: '300 (6 half-day rounds)', source_ref: 'Part XXII §38', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C2-TGT-09', item: 'Community, religious & local leaders in IDP rights workshops', target: '300 (6 one-day rounds)', source_ref: 'Part XXII §38', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C2-TGT-10', item: 'Dialogue forums on women’s and children’s rights', target: '300 people (6 one-day rounds)', source_ref: 'Part XXII §38', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C2-TGT-11', item: 'Schools supported; gardens & pad centres strengthened', target: '4 schools; 2 gardens & pad centres', source_ref: 'Part XXII §38', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C2-TGT-12', item: 'Health centres supported', target: '2 health centres', source_ref: 'Part XXII §38', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C2-TGT-13', item: 'Annual health insurance for mothers (CBHI)', target: '750 at ETB 2,000 for 1 year', source_ref: 'Part XXII §38', status: 'PROPOSED_PENDING_APPROVAL' },
  { id: 'C2-TGT-14', item: 'Partner CBOs receiving seed money & operating support', target: '4 partner CBOs', flag: 'Repeated output IDs 1.1.2 / 2.2.2; Outcome 2.3 numbered 3.2.x; org efficiency "--%"', source_ref: 'Part XXII §38', status: 'PROPOSED_PENDING_APPROVAL' },
];

export const PHASE_1_HISTORICAL_REFERENCE = [
  { measure: 'Component 1 households', value: '621 (3,105 people)', scope: 'COMPONENT_1', status: 'HISTORICAL' },
  { measure: 'Productive income (before → after)', value: '2.23% → 64%', scope: 'COMPONENT_1', status: 'HISTORICAL' },
  { measure: 'Savings', value: '2.40% → 96%', scope: 'COMPONENT_1', status: 'HISTORICAL' },
  { measure: 'Food security', value: '1% → 99%', scope: 'COMPONENT_1', status: 'HISTORICAL' },
  { measure: 'Education; social cohesion', value: '78.2% → 98%; 53.6% → 87%', scope: 'COMPONENT_1', status: 'HISTORICAL' },
  { measure: 'Self-confidence; safety', value: '76.8% → 99%; 36.8% → 84%', scope: 'COMPONENT_1', status: 'HISTORICAL' },
  { measure: 'Year II vocational enrolment & completion', value: '319 enrolled; 266 completed', scope: 'COMPONENT_1', status: 'HISTORICAL' },
  { measure: 'Businesses established/expanded; wage jobs', value: '245; 139', scope: 'COMPONENT_1', status: 'HISTORICAL' },
  { measure: 'Emergency cash; persons with disabilities', value: '135 households; 15 people', scope: 'COMPONENT_1', status: 'HISTORICAL' },
  { measure: 'Component 2 baseline (n = 380)', value: '90.79% no credit; 80.53% no savings; 54.21% daily labour', scope: 'COMPONENT_2_ONLY', status: 'HISTORICAL' },
  { measure: 'Component 2 mean monthly income (endline)', value: 'ETB 1,673 → ETB 9,325 (n = 550)', scope: 'COMPONENT_2_ONLY', status: 'DISPUTED' },
  { measure: 'Loans repaid at endline', value: 'ETB 1,878,888 (68%)', scope: 'COMPONENT_2_ONLY', status: 'DISPUTED' },
  { measure: 'CBHI households', value: '437', scope: 'COMPONENT_2_ONLY', status: 'DISPUTED' },
];

export const PHASE_2_PARTNER_CBOS = [
  '03 Kebele Iddiroch Union Charity Association',
  'Bekure 05 Iddirs Union Charity Association',
  'Tebase Iddroch Union Charity Development Association',
  'Kebele 08 Residents Community Volunteer Development Association',
];

export const INSTITUTION_ALIASES = {
  schools_phase_1: [
    { official_pending: 'Chollie Primary School', aliases: ['Chollie', 'Chola'] },
    { official_pending: 'Model No. 2 School', aliases: ['Model No. 2', 'Model 2'] },
  ],
  health_centres_phase_1: [
    { official_pending: 'Debre Birhan 04 Health Centre', aliases: ['04', 'DB 04'] },
    { official_pending: 'Tebasie Health Centre', aliases: ['Tebasie', 'Tebase'] },
  ],
};
