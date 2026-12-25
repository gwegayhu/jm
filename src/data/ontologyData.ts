import {
  ApprovalRequest,
  EducationHealthRecord,
  Household,
  LogFrameIndicator,
  ProtectionCase,
  ReconciliationItem,
  SavingsGroup,
  SourceDocument,
  UserRole,
} from '../types/mignote';

export type OntologyModuleId =
  | 'MOD_A'
  | 'MOD_B'
  | 'MOD_C'
  | 'MOD_D'
  | 'MOD_E'
  | 'MOD_F'
  | 'MOD_G'
  | 'MOD_H'
  | 'MOD_I'
  | 'MOD_J';

export type NodeShape =
  | 'institution'
  | 'location'
  | 'person'
  | 'intervention'
  | 'finance'
  | 'protection'
  | 'service'
  | 'indicator'
  | 'evidence'
  | 'agent';

export type TemporalPhase = 'ALL' | 'HISTORICAL' | 'CURRENT' | 'TARGET';
export type AccessClassification = 'PUBLIC_AGGREGATE' | 'INTERNAL' | 'RESTRICTED_PERSONAL' | 'PROTECTED_VAULT';
export type ProvenanceStatus =
  | 'VERIFIED'
  | 'HISTORICAL'
  | 'DEMO_DATA'
  | 'PROPOSED'
  | 'UNVERIFIED';

export interface OntologyModuleDef {
  id: OntologyModuleId;
  code: string;
  name: string;
  nameAm: string;
  shortName: string;
  color: string;
  bgTint: string;
  borderTint: string;
  shape: NodeShape;
  summary: string;
  restricted?: boolean;
  coreEntities: string[];
  coreRelationships: string[];
}

export interface OntologyNode {
  id: string;
  uri: string;
  label: string;
  labelAm?: string;
  moduleId: OntologyModuleId;
  entityClass: string;
  shape: NodeShape;
  component: 'ALL' | 'COMPONENT_1' | 'COMPONENT_2';
  period: 'ALL' | 'HISTORICAL' | 'CURRENT' | 'TARGET';
  verificationStatus: ProvenanceStatus;
  accessLevel: AccessClassification;
  sourceRef: string;
  validFrom: string;
  validTo: string;
  description: string;
  descriptionAm?: string;
  attributes: Record<string, string | number | boolean | null>;
}

export interface OntologyEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  description: string;
  validFrom: string;
  validTo: string;
  sourceRef: string;
  verificationStatus: ProvenanceStatus;
  accessLevel: AccessClassification;
  period: 'ALL' | 'HISTORICAL' | 'CURRENT' | 'TARGET';
  causalTier?: 'STRUCTURAL' | 'LOGICAL_CONTRIBUTION' | 'OBSERVED_ASSOCIATION' | 'CAUSAL_EVIDENCE' | 'GOVERNANCE';
}

export interface SchemaClassEntry {
  id: string;
  name: string;
  parentClass: string;
  moduleId: OntologyModuleId;
  cardinalityHint: string;
  accessLevel: AccessClassification;
  standardMapping: string;
  attributes: string[];
  definition: string;
  status: 'APPROVED' | 'PROPOSED';
}

export interface SchemaRelationEntry {
  id: string;
  type: string;
  domain: string;
  range: string;
  moduleId: OntologyModuleId;
  cardinality: string;
  description: string;
  accessLevel: AccessClassification;
  status: 'APPROVED' | 'PROPOSED';
}

export const ONTOLOGY_MODULES: OntologyModuleDef[] = [
  {
    id: 'MOD_A',
    code: 'A',
    name: 'Institutional & Governance',
    nameAm: 'ተቋማዊ እና አስተዳደር',
    shortName: 'Institutions',
    color: '#0D2240',
    bgTint: '#EEF3F9',
    borderTint: '#C8D6E6',
    shape: 'institution',
    summary: 'Donor, implementing partners (EOTC-DICAC, JeCCDO), coordination unit, CBO unions, governance committees, and service actors.',
    coreEntities: ['Mignote Project', 'Donor', 'EOTC-DICAC', 'JeCCDO', 'Programme Director', 'MEAL Officer', 'CBO Union', 'Community Steering Committee', 'Local Administration', 'Market Actor'],
    coreRelationships: ['FUNDED_BY', 'IMPLEMENTED_BY', 'COORDINATED_BY', 'MANAGED_BY', 'PARTNERS_WITH', 'APPROVES', 'ACCOUNTABLE_TO', 'PROVIDES_SERVICE_TO'],
  },
  {
    id: 'MOD_B',
    code: 'B',
    name: 'Geography & Community',
    nameAm: 'ጂኦግራፊ እና ማህበረሰብ',
    shortName: 'Geography',
    color: '#0057B8',
    bgTint: '#EBF3FD',
    borderTint: '#BCD6F7',
    shape: 'location',
    summary: 'Schematic Ethiopian geographic hierarchy linking Addis Ababa sub-cities and Debre Birhan kebeles to components and facilities. No unverified GPS coordinates.',
    coreEntities: ['Country (Ethiopia)', 'City', 'Sub-City / Woreda', 'Kebele', 'Implementation Site', 'Market Location', 'Health Facility', 'School'],
    coreRelationships: ['LOCATED_IN', 'IMPLEMENTED_IN', 'SERVES', 'OPERATES_IN', 'COVERS', 'PART_OF'],
  },
  {
    id: 'MOD_C',
    code: 'C',
    name: 'Beneficiary & Household',
    nameAm: 'ተጠቃሚ እና ቤተሰብ',
    shortName: 'Households',
    color: '#2563EB',
    bgTint: '#EFF6FF',
    borderTint: '#BFDBFE',
    shape: 'person',
    summary: 'Pseudonymous household and individual lifecycle model from Registration through Eligibility, Baseline, Intervention, Reassessment, and Graduation.',
    coreEntities: ['Household', 'Beneficiary', 'Household Head', 'Woman', 'Youth', 'Person with Disability', 'Household Cohort', 'Eligibility Assessment', 'Home Visit'],
    coreRelationships: ['BELONGS_TO_HOUSEHOLD', 'REGISTERED_IN', 'ASSESSED_BY', 'ENROLLED_IN', 'LIVES_IN', 'GRADUATES_FROM', 'SUPPORTED_BY'],
  },
  {
    id: 'MOD_D',
    code: 'D',
    name: 'Livelihood & Self-Reliance',
    nameAm: 'ኑሮ ማሻሻያ እና ራስ-መቻል',
    shortName: 'Livelihoods',
    color: '#0E8A44',
    bgTint: '#E6F6EC',
    borderTint: '#BBE7CC',
    shape: 'intervention',
    summary: 'Livelihood roadmaps, configurable 12-domain SRI (8 documented, 4 pending official instrument), training, microenterprises, and markets.',
    coreEntities: ['Livelihood Intervention', 'Livelihood Roadmap', 'Self-Reliance Index (SRI)', 'SRI Domain', 'Microenterprise', 'Skills Training', 'Market Assessment', 'Graduation Mentor'],
    coreRelationships: ['HAS_ROADMAP', 'HAS_SRI_ASSESSMENT', 'HAS_SRI_DOMAIN', 'PARTICIPATES_IN_TRAINING', 'ESTABLISHES_BUSINESS', 'CONNECTED_TO_MARKET', 'CONTRIBUTES_TO_GRADUATION'],
  },
  {
    id: 'MOD_E',
    code: 'E',
    name: 'VSLA & WEEG Finance',
    nameAm: 'VSLA እና WEEG ፋይናንስ',
    shortName: 'VSLA / WEEG',
    color: '#D96B0E',
    bgTint: '#FFF4E6',
    borderTint: '#F7D49B',
    shape: 'finance',
    summary: 'Village Savings & Loan Associations, Women Economic Empowerment Groups, auditable savings/loan events, and pending differential repayment policy.',
    coreEntities: ['VSLA', 'WEEG', 'CBO Union', 'Savings Contribution', 'Revolving Loan', 'Loan Repayment', 'Startup Capital', 'Social Fund'],
    coreRelationships: ['MEMBER_OF_GROUP', 'CONTRIBUTES_SAVINGS_TO', 'RECEIVES_LOAN', 'REPAID_BY', 'GOVERNED_BY', 'RECEIVES_STARTUP_CAPITAL'],
  },
  {
    id: 'MOD_F',
    code: 'F',
    name: 'Protection, Safeguarding & MHPSS',
    nameAm: 'ጥበቃ እና የሥነ-ልቦና ድጋፍ',
    shortName: 'Protection',
    color: '#C81E1E',
    bgTint: '#FEECEC',
    borderTint: '#F8C4C4',
    shape: 'protection',
    summary: 'Logically segregated protection ontology. General views expose only service availability and referral pathways — never identifiable GBV/PSEA/MHPSS cases.',
    restricted: true,
    coreEntities: ['Protection Service', 'Authorized Referral Pathway', 'Consent Record', 'Safeguarding Officer', 'MHPSS Referral (Restricted)', 'Confidential Case (Vault)'],
    coreRelationships: ['PROTECTED_BY', 'HAS_CONSENT_RECORD', 'REFERRED_TO', 'CLOSED_BY_AUTHORIZED_OFFICER'],
  },
  {
    id: 'MOD_G',
    code: 'G',
    name: 'Education, Health & Social Dev.',
    nameAm: 'ትምህርት፣ ጤና እና ማህበራዊ',
    shortName: 'Edu & Health',
    color: '#0D9488',
    bgTint: '#E6F7F5',
    borderTint: '#B2E5DF',
    shape: 'service',
    summary: 'CBHI health insurance enrollment, supported health centres and schools, vulnerable student support, sanitary pads, and social cohesion.',
    coreEntities: ['CBHI Enrollment', 'Health Centre', 'Supported School', 'Vulnerable Student', 'Sanitary Pad Programme', 'Social Cohesion'],
    coreRelationships: ['ENROLLED_IN_CBHI', 'RECEIVES_EDUCATION_SUPPORT', 'ACCESSES_HEALTH_SERVICE', 'BENEFITS_FROM_SANITATION', 'CONTRIBUTES_TO_SOCIAL_COHESION'],
  },
  {
    id: 'MOD_H',
    code: 'H',
    name: 'MEL & Results Framework',
    nameAm: 'MEL እና የውጤት ማዕቀፍ',
    shortName: 'MEL & Evidence',
    color: '#4338CA',
    bgTint: '#EEF0FE',
    borderTint: '#C7CEF9',
    shape: 'indicator',
    summary: 'Theory of Change chain (Inputs → Activities → Outputs → Outcomes → Impact) with full indicator definitions, baselines, targets, evidence, and reports.',
    coreEntities: ['Theory of Change', 'Impact', 'Outcome', 'Output', 'Activity', 'LogFrame Indicator', 'Evidence Source', 'Donor Report'],
    coreRelationships: ['CONTRIBUTES_TO', 'MEASURED_BY', 'HAS_BASELINE', 'HAS_TARGET', 'VERIFIED_BY', 'SUPPORTED_BY_EVIDENCE', 'REPORTED_IN'],
  },
  {
    id: 'MOD_I',
    code: 'I',
    name: 'Finance & Resource Management',
    nameAm: 'በጀት እና ሀብት አስተዳደር',
    shortName: 'Budgets',
    color: '#B45309',
    bgTint: '#FEF6E7',
    borderTint: '#F5D59B',
    shape: 'finance',
    summary: 'Strict separation between Historical Budget (€2.1M, 2024–2026) and New Programme Budget (€2.9M, 2026–2029), EUR/ETB tracking, inflation risk.',
    coreEntities: ['Project Budget', 'Budget Line', 'Funding Source', 'Expenditure', 'Disbursement', 'Inflation Rate', 'Exchange Rate', 'Grant'],
    coreRelationships: ['ALLOCATED_TO', 'FUNDED_BY', 'DISBURSED_TO', 'AFFECTED_BY_INFLATION', 'HAS_VARIANCE', 'APPROVED_BY'],
  },
  {
    id: 'MOD_J',
    code: 'J',
    name: 'AI Agents & Decision Intelligence',
    nameAm: 'AI ኤጀንቶች እና ውሳኔዎች',
    shortName: 'AI & Approvals',
    color: '#0057B8',
    bgTint: '#E9F2FD',
    borderTint: '#B6D3F6',
    shape: 'agent',
    summary: 'All five server-side Mignote AI agents, human-in-the-loop checkpoints, evidence links, confidence scores, and immutable audit logs.',
    coreEntities: ['Eligibility Agent', 'Livelihood Agent', 'Finance Agent', 'Protection Agent', 'MEL Auditor Agent', 'Human Approval Gate', 'Audit Log'],
    coreRelationships: ['ANALYSES', 'GENERATES', 'RECOMMENDS', 'REQUIRES_APPROVAL', 'USES_EVIDENCE', 'PRODUCES_AUDIT_LOG'],
  },
];

export const MODULE_MAP: Record<OntologyModuleId, OntologyModuleDef> = Object.fromEntries(
  ONTOLOGY_MODULES.map((m) => [m.id, m])
) as Record<OntologyModuleId, OntologyModuleDef>;

export const BASE_ONTOLOGY_NODES: OntologyNode[] = [
  // MODULE A: Institutional & Governance
  {
    id: 'PRJ-MIGNOTE',
    uri: 'https://mignote.org/ontology/Project/Mignote',
    label: 'Mignote (Aspiration) Project',
    labelAm: 'ምኞት ፕሮጀክት',
    moduleId: 'MOD_A',
    entityClass: 'Project',
    shape: 'institution',
    component: 'ALL',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-PROPOSAL-2026',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Multi-partner humanitarian graduation, livelihoods, financial inclusion, and protection programme in Ethiopia.',
    attributes: { country: 'Ethiopia', components: 2, histBudgetEur: 2100000, newBudgetEur: 2900000 },
  },
  {
    id: 'ORG-DONOR-NL',
    uri: 'https://mignote.org/ontology/Donor/EmbassyNL',
    label: 'Embassy of the Netherlands',
    labelAm: 'የኔዘርላንድስ ኤምባሲ',
    moduleId: 'MOD_A',
    entityClass: 'Donor',
    shape: 'institution',
    component: 'ALL',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-PROPOSAL-2026',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Institutional donor funding both historical (2024–2026, €2.1M) and new (2026–2029, €2.9M) phases.',
    attributes: { type: 'Bilateral Donor', role: 'Funding & Strategic Oversight' },
  },
  {
    id: 'ORG-DICAC',
    uri: 'https://mignote.org/ontology/Partner/EOTC-DICAC',
    label: 'EOTC-DICAC (C1)',
    labelAm: 'EOTC-DICAC (ክፍል 1)',
    moduleId: 'MOD_A',
    entityClass: 'ImplementingPartner',
    shape: 'institution',
    component: 'COMPONENT_1',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-PROPOSAL-2026',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Implementing partner for Component 1 in Addis Ababa supporting out-of-camp refugees and host communities.',
    attributes: { component: 'COMPONENT_1', city: 'Addis Ababa', newBudgetEur: 2175000, histHH: 621, newTargetHH: 1000 },
  },
  {
    id: 'ORG-JECCDO',
    uri: 'https://mignote.org/ontology/Partner/JeCCDO',
    label: 'JeCCDO (C2)',
    labelAm: 'ጃኮዶ / JeCCDO (ክፍል 2)',
    moduleId: 'MOD_A',
    entityClass: 'ImplementingPartner',
    shape: 'institution',
    component: 'COMPONENT_2',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-JECCDO-Y2',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Implementing partner for Component 2 in Debre Birhan supporting IDPs and host communities.',
    attributes: { component: 'COMPONENT_2', city: 'Debre Birhan', newBudgetEur: 725000, histWomen: 550, newTargetHH: 'Pending confirmation' },
  },
  {
    id: 'GOV-STEERING',
    uri: 'https://mignote.org/ontology/Governance/SteeringCommittee',
    label: 'Community Steering Committee',
    labelAm: 'የማህበረሰብ ስቲሪንግ ኮሚቴ',
    moduleId: 'MOD_A',
    entityClass: 'GovernanceBody',
    shape: 'institution',
    component: 'ALL',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'INTERNAL',
    sourceRef: 'SRC-PROPOSAL-2026',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Multi-stakeholder body providing community validation, oversight, and targeting legitimacy.',
    attributes: { mandate: 'Selection validation & accountability' },
  },
  {
    id: 'ORG-PCU',
    uri: 'https://mignote.org/ontology/Governance/PCU',
    label: 'Project Coordination Unit',
    labelAm: 'የፕሮጀክት ማስተባበሪያ ክፍል',
    moduleId: 'MOD_A',
    entityClass: 'CoordinationUnit',
    shape: 'institution',
    component: 'ALL',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'INTERNAL',
    sourceRef: 'SRC-PROPOSAL-2026',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Houses Programme Director, MEAL Officer, Finance Officer, and cross-component learning functions.',
    attributes: { roles: 'Director, MEAL, Finance, Safeguarding' },
  },

  // MODULE B: Geography & Community
  {
    id: 'GEO-ET',
    uri: 'https://mignote.org/ontology/Geo/Ethiopia',
    label: 'Ethiopia',
    labelAm: 'ኢትዮጵያ',
    moduleId: 'MOD_B',
    entityClass: 'Country',
    shape: 'location',
    component: 'ALL',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-PROPOSAL-2026',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Country context for both Mignote Project implementation components. Coordinates intentionally omitted until verified.',
    attributes: { isoCode: 'ET', geoPrecision: 'Schematic only' },
  },
  {
    id: 'GEO-AA',
    uri: 'https://mignote.org/ontology/Geo/AddisAbaba',
    label: 'Addis Ababa (4 Sub-Cities)',
    labelAm: 'አዲስ አበባ',
    moduleId: 'MOD_B',
    entityClass: 'City',
    shape: 'location',
    component: 'COMPONENT_1',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-HIST-2026',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Component 1 operational city covering Nefas Silk, Lemi Kora, Bole, and Akaki Kality sub-cities.',
    attributes: { subcities: 'Nefas Silk, Lemi Kora, Bole, Akaki Kality', component: 'C1' },
  },
  {
    id: 'GEO-DB',
    uri: 'https://mignote.org/ontology/Geo/DebreBirhan',
    label: 'Debre Birhan (4 Kebeles)',
    labelAm: 'ደብረ ብርሃን',
    moduleId: 'MOD_B',
    entityClass: 'City',
    shape: 'location',
    component: 'COMPONENT_2',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-JECCDO-Y2',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Component 2 operational city covering Zereyakob, Minilik, Taytu, and Tebase kebeles.',
    attributes: { kebeles: 'Zereyakob, Minilik, Taytu, Tebase', component: 'C2' },
  },

  // MODULE C: Beneficiary & Household
  {
    id: 'COH-HIST',
    uri: 'https://mignote.org/ontology/Cohort/HIST_2024_2026',
    label: 'Historical Cohort (2024–26)',
    labelAm: 'ታሪካዊ ቡድን (2024–26)',
    moduleId: 'MOD_C',
    entityClass: 'HouseholdCohort',
    shape: 'person',
    component: 'ALL',
    period: 'HISTORICAL',
    verificationStatus: 'HISTORICAL',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-HIST-2026',
    validFrom: '2024-09-01',
    validTo: '2026-08-31',
    description: 'Historical reference cohort: C1 621 HH (3,105 ind.) + C2 550 women self-employed. Strictly separated from new targets.',
    attributes: { c1Households: 621, c1Individuals: 3105, c2Women: 550 },
  },
  {
    id: 'COH-2',
    uri: 'https://mignote.org/ontology/Cohort/COHORT_2',
    label: 'Cohort 2 (2026–2028)',
    labelAm: 'ቡድን 2 (2026–2028)',
    moduleId: 'MOD_C',
    entityClass: 'HouseholdCohort',
    shape: 'person',
    component: 'ALL',
    period: 'CURRENT',
    verificationStatus: 'DEMO_DATA',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'DEMO-SEED-2026',
    validFrom: '2026-09-01',
    validTo: '2028-08-31',
    description: 'Active new-programme implementation cohort under €2.9M cycle (demonstration records until live field import).',
    attributes: { phase: 'Active Implementation', status: 'DEMO_DATA' },
  },
  {
    id: 'ELG-PROCESS',
    uri: 'https://mignote.org/ontology/Process/EligibilityAssessment',
    label: 'Eligibility & Targeting Rule',
    labelAm: 'የብቃት እና ምርጫ መስፈርት',
    moduleId: 'MOD_C',
    entityClass: 'EligibilityAssessment',
    shape: 'person',
    component: 'ALL',
    period: 'CURRENT',
    verificationStatus: 'PROPOSED',
    accessLevel: 'INTERNAL',
    sourceRef: 'POL-WEIGHTS-v0.9',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Provisional weighted criteria (v0.9) checking vulnerability, inclusion, 60/40 balance, and fuzzy duplicate holds.',
    attributes: { version: 'v0.9-PROVISIONAL', balanceRatio: '60% Refugee/IDP · 40% Host' },
  },

  // MODULE D: Livelihood & Self-Reliance
  {
    id: 'LIV-ROADMAP',
    uri: 'https://mignote.org/ontology/Livelihood/Roadmap',
    label: 'Livelihood Roadmap Pathway',
    labelAm: 'የኑሮ ማሻሻያ መንገድ',
    moduleId: 'MOD_D',
    entityClass: 'LivelihoodRoadmap',
    shape: 'intervention',
    component: 'ALL',
    period: 'CURRENT',
    verificationStatus: 'DEMO_DATA',
    accessLevel: 'INTERNAL',
    sourceRef: 'DEMO-ROADMAP-2026',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Self-employment or formal employment plan pairing skills training, business plan review, and market linkages.',
    attributes: { pathways: 'Self-Employment / Formal Wage', mentorCaseload: '25–35 HH' },
  },
  {
    id: 'SRI-INDEX',
    uri: 'https://mignote.org/ontology/Livelihood/SRI',
    label: 'Self-Reliance Index (SRI)',
    labelAm: 'የራስ-መቻል መለኪያ (SRI)',
    moduleId: 'MOD_D',
    entityClass: 'SelfRelianceIndex',
    shape: 'intervention',
    component: 'ALL',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-LOGFRAME-ANNEX-V',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: '12-domain self-reliance instrument: 8 domains documented; 4 domains explicitly awaiting official Graduation Criteria import.',
    attributes: { configuredDomains: 8, pendingDomains: 4, totalDomains: 12 },
  },
  {
    id: 'LIV-BIZ',
    uri: 'https://mignote.org/ontology/Livelihood/Microenterprise',
    label: 'Microenterprise & Income',
    labelAm: 'አነስተኛ ንግድ እና ገቢ',
    moduleId: 'MOD_D',
    entityClass: 'Microenterprise',
    shape: 'intervention',
    component: 'ALL',
    period: 'ALL',
    verificationStatus: 'DEMO_DATA',
    accessLevel: 'INTERNAL',
    sourceRef: 'DEMO-SEED-2026',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Urban agriculture, poultry, green jobs, waste recycling, retail kiosks, and tailoring microenterprises.',
    attributes: { sectors: 8, linkage: 'Local value chains & TVET' },
  },
  {
    id: 'LIV-GRAD',
    uri: 'https://mignote.org/ontology/Livelihood/Graduation',
    label: 'Household Graduation',
    labelAm: 'የቤተሰብ ምረቃ',
    moduleId: 'MOD_D',
    entityClass: 'GraduationMilestone',
    shape: 'intervention',
    component: 'ALL',
    period: 'TARGET',
    verificationStatus: 'PROPOSED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-PROPOSAL-2026',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Graduation transition when sustained SRI, income, savings, food security, and resilience criteria are verified.',
    attributes: { criteriaStatus: '4 SRI domains pending import' },
  },

  // MODULE E: VSLA & WEEG Finance
  {
    id: 'FIN-VSLA-AA',
    uri: 'https://mignote.org/ontology/Finance/VSLA_Addis',
    label: 'VSLA Network (Addis)',
    labelAm: 'የVSLA አውታረ-መረብ (አዲስ)',
    moduleId: 'MOD_E',
    entityClass: 'VSLA',
    shape: 'finance',
    component: 'COMPONENT_1',
    period: 'CURRENT',
    verificationStatus: 'DEMO_DATA',
    accessLevel: 'INTERNAL',
    sourceRef: 'DEMO-VSLA-2026',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Village Savings & Loan Associations in Addis Ababa supporting refugee and host households.',
    attributes: { groupType: 'VSLA', component: 'C1' },
  },
  {
    id: 'FIN-WEEG-DB',
    uri: 'https://mignote.org/ontology/Finance/WEEG_DebreBirhan',
    label: 'WEEG & Revolving Fund',
    labelAm: 'WEEG እና ተዘዋዋሪ ብድር',
    moduleId: 'MOD_E',
    entityClass: 'WEEG',
    shape: 'finance',
    component: 'COMPONENT_2',
    period: 'ALL',
    verificationStatus: 'HISTORICAL',
    accessLevel: 'INTERNAL',
    sourceRef: 'SRC-JECCDO-Y2',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Debre Birhan Women Economic Empowerment Groups federated under 4 CBO unions (hist. ETB 1,060,471+ savings, ETB 620,500 loans).',
    attributes: { histSavingsEtb: '1,060,471+', histLoansEtb: 620500, startupCapitalEtb: 8250000 },
  },
  {
    id: 'FIN-LOAN-POL',
    uri: 'https://mignote.org/ontology/Finance/LoanPolicy',
    label: 'Revolving Loan Policy',
    labelAm: 'የተዘዋዋሪ ብድር ፖሊሲ',
    moduleId: 'MOD_E',
    entityClass: 'GroupPolicy',
    shape: 'finance',
    component: 'COMPONENT_2',
    period: 'CURRENT',
    verificationStatus: 'UNVERIFIED',
    accessLevel: 'INTERNAL',
    sourceRef: 'POL-2026-DRAFT-01',
    validFrom: '2026-09-15',
    validTo: '2029-08-31',
    description: 'Proposed differential repayment rule (IDP 25% / Host 50% of ETB 15,000) — PENDING POLICY VERIFICATION.',
    attributes: { status: 'PENDING_POLICY_VERIFICATION', standardLoanEtb: 15000 },
  },

  // MODULE F: Protection, Safeguarding & MHPSS (SEGREGATED!)
  {
    id: 'PROT-SERVICE',
    uri: 'https://mignote.org/ontology/Protection/ServiceAvailability',
    label: 'Protection & MHPSS Services',
    labelAm: 'የጥበቃ እና የሥነ-ልቦና አገልግሎት',
    moduleId: 'MOD_F',
    entityClass: 'ProtectionService',
    shape: 'protection',
    component: 'ALL',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-SAFEGUARDING-SOP',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Service existence node visible in general ontology. Individual GBV/PSEA/child-protection cases remain segregated in the Vault.',
    attributes: { generalExposure: 'Service existence & aggregate counts only', histReferrals: 7 },
  },
  {
    id: 'PROT-GATE',
    uri: 'https://mignote.org/ontology/Protection/ConsentHardGate',
    label: 'Consent Hard Gate',
    labelAm: 'የፈቃድ ጥብቅ መቆጣጠሪያ',
    moduleId: 'MOD_F',
    entityClass: 'ConsentPolicy',
    shape: 'protection',
    component: 'ALL',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PROTECTED_VAULT',
    sourceRef: 'SRC-SAFEGUARDING-SOP',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Mandatory survivor-centred gate blocking external referral packets until explicit informed consent is recorded by an authorized officer.',
    attributes: { enforcement: 'Server-side hard block', roleRequired: 'PROTECTION_OFFICER' },
  },

  // MODULE G: Education, Health & Social Development
  {
    id: 'SOC-CBHI',
    uri: 'https://mignote.org/ontology/Social/CBHI',
    label: 'CBHI Health Insurance',
    labelAm: 'የማህበረሰብ ጤና መድህን (CBHI)',
    moduleId: 'MOD_G',
    entityClass: 'HealthInsurance',
    shape: 'service',
    component: 'COMPONENT_2',
    period: 'ALL',
    verificationStatus: 'HISTORICAL',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-JECCDO-Y2',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Community-Based Health Insurance enrollments (437 hist. ref; 94 demo new cycle) plus 2 supported health centres.',
    attributes: { histEnrollments: 437, demoNewCycle: 94, healthCentres: 2 },
  },
  {
    id: 'SOC-EDU',
    uri: 'https://mignote.org/ontology/Social/EducationSupport',
    label: 'School & Hygiene Support',
    labelAm: 'የትምህርት እና ንፅህና ድጋፍ',
    moduleId: 'MOD_G',
    entityClass: 'EducationIntervention',
    shape: 'service',
    component: 'COMPONENT_2',
    period: 'ALL',
    verificationStatus: 'HISTORICAL',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-JECCDO-Y2',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: '2 supported schools, 502 vulnerable students assisted, and 3,351 reusable sanitary pads produced & distributed (hist.).',
    attributes: { schools: 2, histStudents: 502, histPads: 3351 },
  },

  // MODULE H: MEL & Results Framework
  {
    id: 'MEL-TOC',
    uri: 'https://mignote.org/ontology/MEL/TheoryOfChange',
    label: 'Theory of Change',
    labelAm: 'የለውጥ ንድፈ-ሐሳብ',
    moduleId: 'MOD_H',
    entityClass: 'TheoryOfChange',
    shape: 'indicator',
    component: 'ALL',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-LOGFRAME-ANNEX-V',
    validFrom: '2024-09-01',
    validTo: '2029-08-31',
    description: 'Logical pathway: Inputs → Activities → Outputs → Outcomes → Sustainable Self-Reliance Impact.',
    attributes: { causalRigor: 'Logical contribution (not assumed causation)' },
  },
  {
    id: 'MEL-IMPACT',
    uri: 'https://mignote.org/ontology/MEL/Impact_SelfReliance',
    label: 'Sustainable Self-Reliance',
    labelAm: 'ዘላቂ ራስን መቻል (Impact)',
    moduleId: 'MOD_H',
    entityClass: 'Impact',
    shape: 'indicator',
    component: 'ALL',
    period: 'TARGET',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-LOGFRAME-ANNEX-V',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Long-term programme impact combining economic resilience, social cohesion, education, health, and dignity.',
    attributes: { level: 'Impact', framework: 'Annex V LogFrame' },
  },
  {
    id: 'MEL-REPORT',
    uri: 'https://mignote.org/ontology/MEL/DonorReport',
    label: 'Donor Report (Draft/Final)',
    labelAm: 'የለጋሽ ሪፖርት',
    moduleId: 'MOD_H',
    entityClass: 'Report',
    shape: 'evidence',
    component: 'ALL',
    period: 'CURRENT',
    verificationStatus: 'PROPOSED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'DEMO-REPORT-2026',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Citation-locked report for Embassy of the Kingdom of the Netherlands; requires MEAL validation + Director sign-off.',
    attributes: { workflow: 'DRAFT_REPORT → MEAL_VALIDATED → FINAL_REPORT' },
  },

  // MODULE I: Finance & Resource Management
  {
    id: 'BUD-HIST',
    uri: 'https://mignote.org/ontology/Budget/HIST_2024_2026',
    label: 'Historical Budget (€2.1M)',
    labelAm: 'ታሪካዊ በጀት (€2.1M)',
    moduleId: 'MOD_I',
    entityClass: 'ProjectBudget',
    shape: 'finance',
    component: 'ALL',
    period: 'HISTORICAL',
    verificationStatus: 'HISTORICAL',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-HIST-FIN-2026',
    validFrom: '2024-09-01',
    validTo: '2026-08-31',
    description: 'Historical reference period budget strictly separated from the 2026–2029 programme allocation.',
    attributes: { amountEur: 2100000, period: 'Sep 2024 – Aug 2026' },
  },
  {
    id: 'BUD-NEW',
    uri: 'https://mignote.org/ontology/Budget/NEW_2026_2029',
    label: 'New Programme Budget (€2.9M)',
    labelAm: 'አዲስ በጀት (€2.9M)',
    moduleId: 'MOD_I',
    entityClass: 'ProjectBudget',
    shape: 'finance',
    component: 'ALL',
    period: 'CURRENT',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SRC-PROPOSAL-2026',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: '36-month budget: €2,175,000 Component 1 (EOTC-DICAC) + €725,000 Component 2 (JeCCDO).',
    attributes: { totalEur: 2900000, c1Eur: 2175000, c2Eur: 725000, fxNote: 'EUR/ETB rate recorded per tx date' },
  },
  {
    id: 'FIN-INFLATION',
    uri: 'https://mignote.org/ontology/Risk/InflationExposure',
    label: 'Inflation & FX Risk',
    labelAm: 'የዋጋ ግሽበት እና ምንዛሬ ስጋት',
    moduleId: 'MOD_I',
    entityClass: 'FinancialRisk',
    shape: 'finance',
    component: 'ALL',
    period: 'CURRENT',
    verificationStatus: 'DEMO_DATA',
    accessLevel: 'INTERNAL',
    sourceRef: 'DEMO-FIN-RISK-2026',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Macroeconomic exposure affecting purchasing power of ETB 15,000–18,000 startup grants and revolving loans.',
    attributes: { currencies: 'EUR / ETB', monitorAgent: 'AGENT_3' },
  },

  // MODULE J: AI Agents & Decision Intelligence
  {
    id: 'AGT-1',
    uri: 'https://mignote.org/ontology/Agent/AGENT_1',
    label: 'Eligibility Agent (A1)',
    labelAm: 'የብቃት ኤጀንት (A1)',
    moduleId: 'MOD_J',
    entityClass: 'AIAgent',
    shape: 'agent',
    component: 'ALL',
    period: 'CURRENT',
    verificationStatus: 'VERIFIED',
    accessLevel: 'INTERNAL',
    sourceRef: 'SYS-AGENT-SPEC-v1',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Scores household eligibility using provisional weights and flags duplicate candidates without auto-rejection.',
    attributes: { outputType: 'PROPOSED_ENROLLMENT', model: 'gemini-helium', version: '1.0.0' },
  },
  {
    id: 'AGT-2',
    uri: 'https://mignote.org/ontology/Agent/AGENT_2',
    label: 'Livelihood Agent (A2)',
    labelAm: 'የኑሮ ማሻሻያ ኤጀንት (A2)',
    moduleId: 'MOD_J',
    entityClass: 'AIAgent',
    shape: 'agent',
    component: 'ALL',
    period: 'CURRENT',
    verificationStatus: 'VERIFIED',
    accessLevel: 'INTERNAL',
    sourceRef: 'SYS-AGENT-SPEC-v1',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Drafts tailored livelihood roadmaps separating confirmed vs. hypothetical partner market opportunities.',
    attributes: { outputType: 'PROPOSED_GRANT', model: 'gemini-helium', version: '1.0.0' },
  },
  {
    id: 'AGT-3',
    uri: 'https://mignote.org/ontology/Agent/AGENT_3',
    label: 'Finance Watch Agent (A3)',
    labelAm: 'የፋይናንስ ኤጀንት (A3)',
    moduleId: 'MOD_J',
    entityClass: 'AIAgent',
    shape: 'agent',
    component: 'ALL',
    period: 'CURRENT',
    verificationStatus: 'VERIFIED',
    accessLevel: 'INTERNAL',
    sourceRef: 'SYS-AGENT-SPEC-v1',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Monitors budget variance, repayment anomalies, inflation erosion, and warns on unverified loan policies.',
    attributes: { outputType: 'FINANCE_ALERT', model: 'gemini-helium', version: '1.0.0' },
  },
  {
    id: 'AGT-4',
    uri: 'https://mignote.org/ontology/Agent/AGENT_4',
    label: 'Protection Triage Agent (A4)',
    labelAm: 'የጥበቃ ኤጀንት (A4)',
    moduleId: 'MOD_J',
    entityClass: 'AIAgent',
    shape: 'agent',
    component: 'ALL',
    period: 'CURRENT',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PROTECTED_VAULT',
    sourceRef: 'SYS-AGENT-SPEC-v1',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Operates exclusively inside the Segregated Protection Vault with automated PII redaction and Consent Hard Gate.',
    attributes: { outputType: 'TRIAGE_ASSESSMENT', model: 'gemini-helium', roleRequired: 'PROTECTION_OFFICER' },
  },
  {
    id: 'AGT-5',
    uri: 'https://mignote.org/ontology/Agent/AGENT_5',
    label: 'MEL Auditor Agent (A5)',
    labelAm: 'የMEL ኦዲተር ኤጀንት (A5)',
    moduleId: 'MOD_J',
    entityClass: 'AIAgent',
    shape: 'agent',
    component: 'ALL',
    period: 'CURRENT',
    verificationStatus: 'VERIFIED',
    accessLevel: 'INTERNAL',
    sourceRef: 'SYS-AGENT-SPEC-v1',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Produces citation-locked DRAFT_REPORT outputs preserving missing-denominator and reconciliation audit flags.',
    attributes: { outputType: 'DRAFT_REPORT', model: 'gemini-helium', version: '1.0.0' },
  },
  {
    id: 'HITL-GATE',
    uri: 'https://mignote.org/ontology/Governance/HumanApprovalGate',
    label: 'Human Approval Gate',
    labelAm: 'የሰው ማፅደቂያ በር',
    moduleId: 'MOD_J',
    entityClass: 'HumanCheckpoint',
    shape: 'agent',
    component: 'ALL',
    period: 'ALL',
    verificationStatus: 'VERIFIED',
    accessLevel: 'PUBLIC_AGGREGATE',
    sourceRef: 'SYS-GOVERNANCE-RULES',
    validFrom: '2026-09-01',
    validTo: '2029-08-31',
    description: 'Mandatory checkpoint preventing AI agents from silently mutating authoritative beneficiary, grant, finance, or MEL records.',
    attributes: { rule: 'No silent mutation', auditLogged: true },
  },
];

export const BASE_ONTOLOGY_EDGES: OntologyEdge[] = [
  // Governance & Geography
  { id: 'E-01', source: 'PRJ-MIGNOTE', target: 'ORG-DONOR-NL', type: 'FUNDED_BY', description: 'Mignote Project is funded by the Embassy of the Kingdom of the Netherlands.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'GOVERNANCE' },
  { id: 'E-02', source: 'PRJ-MIGNOTE', target: 'ORG-DICAC', type: 'IMPLEMENTED_BY', description: 'Component 1 implemented by EOTC-DICAC in Addis Ababa.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'GOVERNANCE' },
  { id: 'E-03', source: 'PRJ-MIGNOTE', target: 'ORG-JECCDO', type: 'IMPLEMENTED_BY', description: 'Component 2 implemented by JeCCDO in Debre Birhan.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-JECCDO-Y2', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'GOVERNANCE' },
  { id: 'E-04', source: 'PRJ-MIGNOTE', target: 'ORG-PCU', type: 'COORDINATED_BY', description: 'Cross-component MEAL, finance, and safeguarding coordination.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'INTERNAL', period: 'ALL', causalTier: 'GOVERNANCE' },
  { id: 'E-05', source: 'GOV-STEERING', target: 'ORG-PCU', type: 'ADVISES_AND_VALIDATES', description: 'Provides community oversight and targeting validation.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'INTERNAL', period: 'ALL', causalTier: 'GOVERNANCE' },
  { id: 'E-06', source: 'ORG-DICAC', target: 'GEO-AA', type: 'IMPLEMENTED_IN', description: 'Component 1 operates across 4 sub-cities in Addis Ababa.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-HIST-2026', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'STRUCTURAL' },
  { id: 'E-07', source: 'ORG-JECCDO', target: 'GEO-DB', type: 'IMPLEMENTED_IN', description: 'Component 2 operates across 4 kebeles in Debre Birhan.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-JECCDO-Y2', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'STRUCTURAL' },
  { id: 'E-08', source: 'GEO-AA', target: 'GEO-ET', type: 'PART_OF', description: 'Administrative containment within Ethiopia.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'STRUCTURAL' },
  { id: 'E-09', source: 'GEO-DB', target: 'GEO-ET', type: 'PART_OF', description: 'Administrative containment within Ethiopia.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'STRUCTURAL' },

  // Cohorts & Eligibility
  { id: 'E-10', source: 'COH-HIST', target: 'GEO-AA', type: 'LOCATED_IN', description: 'Historical C1 cohort: 621 HH (3,105 individuals).', validFrom: '2024-09-01', validTo: '2026-08-31', sourceRef: 'SRC-HIST-2026', verificationStatus: 'HISTORICAL', accessLevel: 'PUBLIC_AGGREGATE', period: 'HISTORICAL', causalTier: 'STRUCTURAL' },
  { id: 'E-11', source: 'COH-HIST', target: 'GEO-DB', type: 'LOCATED_IN', description: 'Historical C2 cohort: 550 women self-employed.', validFrom: '2024-09-01', validTo: '2026-08-31', sourceRef: 'SRC-JECCDO-Y2', verificationStatus: 'HISTORICAL', accessLevel: 'PUBLIC_AGGREGATE', period: 'HISTORICAL', causalTier: 'STRUCTURAL' },
  { id: 'E-12', source: 'COH-2', target: 'GEO-AA', type: 'LOCATED_IN', description: 'New cycle C1 cohort (target 1,000 HH proposed).', validFrom: '2026-09-01', validTo: '2028-08-31', sourceRef: 'DEMO-SEED-2026', verificationStatus: 'DEMO_DATA', accessLevel: 'PUBLIC_AGGREGATE', period: 'CURRENT', causalTier: 'STRUCTURAL' },
  { id: 'E-13', source: 'COH-2', target: 'GEO-DB', type: 'LOCATED_IN', description: 'New cycle C2 cohort (3-year target pending confirmation).', validFrom: '2026-09-01', validTo: '2028-08-31', sourceRef: 'DEMO-SEED-2026', verificationStatus: 'DEMO_DATA', accessLevel: 'PUBLIC_AGGREGATE', period: 'CURRENT', causalTier: 'STRUCTURAL' },
  { id: 'E-14', source: 'COH-2', target: 'ELG-PROCESS', type: 'ASSESSED_BY', description: 'New households undergo provisional eligibility & conflict-sensitivity screening.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'POL-WEIGHTS-v0.9', verificationStatus: 'PROPOSED', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'GOVERNANCE' },
  { id: 'E-15', source: 'GOV-STEERING', target: 'ELG-PROCESS', type: 'APPROVES', description: 'Validates targeting lists and community balance ratios.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'GOVERNANCE' },

  // Livelihoods, Self-Reliance & Graduation Chain
  { id: 'E-16', source: 'COH-2', target: 'LIV-ROADMAP', type: 'HAS_ROADMAP', description: 'Enrolled households co-develop tailored graduation roadmaps with mentors.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'DEMO-ROADMAP-2026', verificationStatus: 'DEMO_DATA', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'LOGICAL_CONTRIBUTION' },
  { id: 'E-17', source: 'LIV-ROADMAP', target: 'LIV-BIZ', type: 'ESTABLISHES_BUSINESS', description: 'Roadmap training and grants support microenterprise launch or wage placement.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'DEMO-ROADMAP-2026', verificationStatus: 'DEMO_DATA', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'LOGICAL_CONTRIBUTION' },
  { id: 'E-18', source: 'LIV-BIZ', target: 'SRI-INDEX', type: 'IMPROVES_SELF_RELIANCE', description: 'Stable income and productive assets logically contribute to higher SRI scores.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-LOGFRAME-ANNEX-V', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'OBSERVED_ASSOCIATION' },
  { id: 'E-19', source: 'SRI-INDEX', target: 'LIV-GRAD', type: 'CONTRIBUTES_TO_GRADUATION', description: 'Sustained scores across configured SRI domains inform graduation readiness.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SRC-LOGFRAME-ANNEX-V', verificationStatus: 'PROPOSED', accessLevel: 'PUBLIC_AGGREGATE', period: 'TARGET', causalTier: 'LOGICAL_CONTRIBUTION' },
  { id: 'E-20', source: 'LIV-GRAD', target: 'MEL-IMPACT', type: 'CONTRIBUTES_TO', description: 'Graduated households contribute to sustainable community self-reliance.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'TARGET', causalTier: 'LOGICAL_CONTRIBUTION' },

  // VSLA & WEEG Finance
  { id: 'E-21', source: 'COH-2', target: 'FIN-VSLA-AA', type: 'MEMBER_OF_GROUP', description: 'Addis Ababa households participate in VSLA savings cycles.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'DEMO-VSLA-2026', verificationStatus: 'DEMO_DATA', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'STRUCTURAL' },
  { id: 'E-22', source: 'COH-HIST', target: 'FIN-WEEG-DB', type: 'MEMBER_OF_GROUP', description: 'Debre Birhan women formed WEEGs under 4 CBO unions (hist.).', validFrom: '2024-09-01', validTo: '2026-08-31', sourceRef: 'SRC-JECCDO-Y2', verificationStatus: 'HISTORICAL', accessLevel: 'PUBLIC_AGGREGATE', period: 'HISTORICAL', causalTier: 'STRUCTURAL' },
  { id: 'E-23', source: 'FIN-VSLA-AA', target: 'SRI-INDEX', type: 'IMPROVES_SELF_RELIANCE', description: 'Regular savings build shock absorption tracked in SRI Domain 11.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SRC-LOGFRAME-ANNEX-V', verificationStatus: 'DEMO_DATA', accessLevel: 'PUBLIC_AGGREGATE', period: 'CURRENT', causalTier: 'OBSERVED_ASSOCIATION' },
  { id: 'E-24', source: 'FIN-WEEG-DB', target: 'LIV-BIZ', type: 'RECEIVES_STARTUP_CAPITAL', description: 'Startup capital (ETB 8.25M hist.) and revolving loans finance women-led businesses.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-JECCDO-Y2', verificationStatus: 'HISTORICAL', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'OBSERVED_ASSOCIATION' },
  { id: 'E-25', source: 'FIN-WEEG-DB', target: 'FIN-LOAN-POL', type: 'GOVERNED_BY', description: 'Revolving fund loans reference draft differential repayment policy (pending verification).', validFrom: '2026-09-15', validTo: '2029-08-31', sourceRef: 'POL-2026-DRAFT-01', verificationStatus: 'UNVERIFIED', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'GOVERNANCE' },

  // Protection (Segregated Service Existence Only)
  { id: 'E-26', source: 'PRJ-MIGNOTE', target: 'PROT-SERVICE', type: 'PROTECTED_BY', description: 'Safeguarding & MHPSS referral services exist across both components without exposing cases.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-SAFEGUARDING-SOP', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'GOVERNANCE' },
  { id: 'E-27', source: 'PROT-SERVICE', target: 'PROT-GATE', type: 'HAS_CONSENT_RECORD', description: 'Every external protection referral requires verified informed consent.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-SAFEGUARDING-SOP', verificationStatus: 'VERIFIED', accessLevel: 'PROTECTED_VAULT', period: 'ALL', causalTier: 'GOVERNANCE' },

  // Education, Health & Social
  { id: 'E-28', source: 'GEO-DB', target: 'SOC-CBHI', type: 'SERVES', description: 'CBHI office and 2 supported health centres serve Debre Birhan communities.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-JECCDO-Y2', verificationStatus: 'HISTORICAL', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'STRUCTURAL' },
  { id: 'E-29', source: 'GEO-DB', target: 'SOC-EDU', type: 'SERVES', description: '2 supported schools assisting 502 vulnerable students and menstrual hygiene programme.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-JECCDO-Y2', verificationStatus: 'HISTORICAL', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'STRUCTURAL' },
  { id: 'E-30', source: 'SOC-CBHI', target: 'MEL-IMPACT', type: 'CONTRIBUTES_TO', description: 'Health shock protection supports durable household resilience.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-JECCDO-Y2', verificationStatus: 'HISTORICAL', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'LOGICAL_CONTRIBUTION' },
  { id: 'E-31', source: 'SOC-EDU', target: 'MEL-IMPACT', type: 'CONTRIBUTES_TO', description: 'Student retention and hygiene dignity support intergenerational self-reliance.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-JECCDO-Y2', verificationStatus: 'HISTORICAL', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'LOGICAL_CONTRIBUTION' },

  // Budgets & Macro Risk
  { id: 'E-32', source: 'ORG-DONOR-NL', target: 'BUD-HIST', type: 'FUNDED_BY', description: 'Historical phase budget (€2.1M · Sep 2024–Aug 2026).', validFrom: '2024-09-01', validTo: '2026-08-31', sourceRef: 'SRC-HIST-FIN-2026', verificationStatus: 'HISTORICAL', accessLevel: 'PUBLIC_AGGREGATE', period: 'HISTORICAL', causalTier: 'STRUCTURAL' },
  { id: 'E-33', source: 'ORG-DONOR-NL', target: 'BUD-NEW', type: 'FUNDED_BY', description: 'New phase budget (€2.9M · Sep 2026–Aug 2029).', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'CURRENT', causalTier: 'STRUCTURAL' },
  { id: 'E-34', source: 'BUD-NEW', target: 'ORG-DICAC', type: 'ALLOCATED_TO', description: '€2,175,000 allocated to Component 1 (Addis Ababa).', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'CURRENT', causalTier: 'STRUCTURAL' },
  { id: 'E-35', source: 'BUD-NEW', target: 'ORG-JECCDO', type: 'ALLOCATED_TO', description: '€725,000 allocated to Component 2 (Debre Birhan).', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'CURRENT', causalTier: 'STRUCTURAL' },
  { id: 'E-36', source: 'BUD-NEW', target: 'FIN-INFLATION', type: 'AFFECTED_BY_INFLATION', description: 'Inflation erodes real ETB value of startup capital and revolving loans.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'DEMO-FIN-RISK-2026', verificationStatus: 'DEMO_DATA', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'OBSERVED_ASSOCIATION' },
  { id: 'E-37', source: 'BUD-NEW', target: 'LIV-ROADMAP', type: 'DISBURSED_TO', description: 'Funds skills training, business development, and proposed grants.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'LOGICAL_CONTRIBUTION' },

  // MEL & Evidence
  { id: 'E-38', source: 'MEL-TOC', target: 'MEL-IMPACT', type: 'CONTRIBUTES_TO', description: 'Results chain culminates in sustainable household self-reliance.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-LOGFRAME-ANNEX-V', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'LOGICAL_CONTRIBUTION' },
  { id: 'E-39', source: 'SRI-INDEX', target: 'MEL-TOC', type: 'MEASURED_BY', description: 'SRI outcomes populate core LogFrame outcome indicators.', validFrom: '2024-09-01', validTo: '2029-08-31', sourceRef: 'SRC-LOGFRAME-ANNEX-V', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'STRUCTURAL' },
  { id: 'E-40', source: 'MEL-TOC', target: 'MEL-REPORT', type: 'REPORTED_IN', description: 'Validated indicator actuals and audit flags feed donor reports.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'DEMO-REPORT-2026', verificationStatus: 'PROPOSED', accessLevel: 'PUBLIC_AGGREGATE', period: 'CURRENT', causalTier: 'GOVERNANCE' },
  { id: 'E-41', source: 'MEL-REPORT', target: 'ORG-DONOR-NL', type: 'ACCOUNTABLE_TO', description: 'Periodic donor reporting to the Embassy of the Kingdom of the Netherlands.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SRC-PROPOSAL-2026', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'CURRENT', causalTier: 'GOVERNANCE' },

  // AI Agents & Human-in-the-Loop
  { id: 'E-42', source: 'AGT-1', target: 'ELG-PROCESS', type: 'ANALYSES', description: 'Evaluates intake records against provisional scoring weights and duplicate checks.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SYS-AGENT-SPEC-v1', verificationStatus: 'VERIFIED', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'GOVERNANCE' },
  { id: 'E-43', source: 'AGT-2', target: 'LIV-ROADMAP', type: 'RECOMMENDS', description: 'Drafts pathway recommendations separating confirmed vs. hypothetical partners.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SYS-AGENT-SPEC-v1', verificationStatus: 'VERIFIED', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'GOVERNANCE' },
  { id: 'E-44', source: 'AGT-3', target: 'FIN-INFLATION', type: 'FLAGS_RISK', description: 'Flags variance, repayment anomalies, and inflation exposure.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SYS-AGENT-SPEC-v1', verificationStatus: 'VERIFIED', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'GOVERNANCE' },
  { id: 'E-45', source: 'AGT-4', target: 'PROT-GATE', type: 'ENFORCES', description: 'Triage agent respects Consent Hard Gate after server-side PII redaction.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SYS-AGENT-SPEC-v1', verificationStatus: 'VERIFIED', accessLevel: 'PROTECTED_VAULT', period: 'CURRENT', causalTier: 'GOVERNANCE' },
  { id: 'E-46', source: 'AGT-5', target: 'MEL-REPORT', type: 'GENERATES', description: 'Drafts citation-locked donor reports with honest audit flags.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SYS-AGENT-SPEC-v1', verificationStatus: 'VERIFIED', accessLevel: 'INTERNAL', period: 'CURRENT', causalTier: 'GOVERNANCE' },
  { id: 'E-47', source: 'AGT-1', target: 'HITL-GATE', type: 'REQUIRES_APPROVAL', description: 'Enrollment recommendations cannot mutate registry without human approval.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SYS-GOVERNANCE-RULES', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'GOVERNANCE' },
  { id: 'E-48', source: 'AGT-2', target: 'HITL-GATE', type: 'REQUIRES_APPROVAL', description: 'Grant proposals require officer verification and human sign-off.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SYS-GOVERNANCE-RULES', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'GOVERNANCE' },
  { id: 'E-49', source: 'AGT-3', target: 'HITL-GATE', type: 'REQUIRES_APPROVAL', description: 'Budget reallocations and policy shifts require finance approval.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SYS-GOVERNANCE-RULES', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'GOVERNANCE' },
  { id: 'E-50', source: 'AGT-5', target: 'HITL-GATE', type: 'REQUIRES_APPROVAL', description: 'Draft reports require MEAL validation and Programme Director sign-off.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SYS-GOVERNANCE-RULES', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'GOVERNANCE' },
  { id: 'E-51', source: 'HITL-GATE', target: 'ORG-PCU', type: 'APPROVED_BY', description: 'Authorized human officers approve, reject, or request information.', validFrom: '2026-09-01', validTo: '2029-08-31', sourceRef: 'SYS-GOVERNANCE-RULES', verificationStatus: 'VERIFIED', accessLevel: 'PUBLIC_AGGREGATE', period: 'ALL', causalTier: 'GOVERNANCE' },
];

export interface LiveHydrationInput {
  role: UserRole;
  households: Household[];
  savingsGroups: SavingsGroup[];
  eduHealth: EducationHealthRecord[];
  indicators: LogFrameIndicator[];
  sourceDocuments: SourceDocument[];
  approvals: ApprovalRequest[];
  protectionCases: ProtectionCase[];
  reconciliationItems: ReconciliationItem[];
}

export function buildLiveOntologyGraph(input: LiveHydrationInput): {
  nodes: OntologyNode[];
  edges: OntologyEdge[];
} {
  const isProtectionOfficer = input.role === 'PROTECTION_OFFICER';
  const nodes: OntologyNode[] = [...BASE_ONTOLOGY_NODES];
  const edges: OntologyEdge[] = [...BASE_ONTOLOGY_EDGES];

  // Hydrate named CBO unions (real entities from Debre Birhan)
  const cboNames = Array.from(
    new Set(input.savingsGroups.map((g) => g.cbo_union).filter((v): v is string => Boolean(v)))
  );
  cboNames.forEach((cbo, idx) => {
    const groups = input.savingsGroups.filter((g) => g.cbo_union === cbo);
    const totalMembers = groups.reduce((s, g) => s + g.members_count, 0);
    const totalSavings = groups.reduce((s, g) => s + g.total_savings_etb, 0);
    const id = `CBO-${idx + 1}`;
    nodes.push({
      id,
      uri: `https://mignote.org/ontology/CBO/${encodeURIComponent(cbo.replace(/\s+/g, '_'))}`,
      label: cbo,
      moduleId: 'MOD_A',
      entityClass: 'CommunityBasedOrganization',
      shape: 'institution',
      component: 'COMPONENT_2',
      period: 'ALL',
      verificationStatus: 'DEMO_DATA',
      accessLevel: 'PUBLIC_AGGREGATE',
      sourceRef: 'DEMO-WEEG-2026',
      validFrom: '2024-09-01',
      validTo: '2029-08-31',
      description: `Federated CBO union overseeing ${groups.length} WEEG group(s) in ${groups[0]?.location ?? 'Debre Birhan'}.`,
      attributes: { groups: groups.length, members: totalMembers, demoSavingsEtb: totalSavings, location: groups[0]?.location ?? 'Debre Birhan' },
    });
    edges.push({
      id: `E-CBO-ORG-${idx + 1}`,
      source: id,
      target: 'ORG-JECCDO',
      type: 'PARTNERS_WITH',
      description: `${cbo} partners with JeCCDO on community mobilization and revolving fund governance.`,
      validFrom: '2024-09-01',
      validTo: '2029-08-31',
      sourceRef: 'SRC-JECCDO-Y2',
      verificationStatus: 'DEMO_DATA',
      accessLevel: 'PUBLIC_AGGREGATE',
      period: 'ALL',
      causalTier: 'GOVERNANCE',
    });
    edges.push({
      id: `E-CBO-WEEG-${idx + 1}`,
      source: id,
      target: 'FIN-WEEG-DB',
      type: 'MANAGED_BY',
      description: `Oversees federated WEEG groups under ${cbo}.`,
      validFrom: '2024-09-01',
      validTo: '2029-08-31',
      sourceRef: 'DEMO-WEEG-2026',
      verificationStatus: 'DEMO_DATA',
      accessLevel: 'PUBLIC_AGGREGATE',
      period: 'ALL',
      causalTier: 'STRUCTURAL',
    });
  });

  // Hydrate key LogFrame indicators (keep graph readable: top 7 core indicators)
  input.indicators.slice(0, 7).forEach((ind, idx) => {
    const id = `IND-${ind.code}`;
    const hasMissingDenom = ind.denominator === null || ind.reconciliation_flag === 'MISSING_DENOMINATOR';
    const hasConflict = ind.reconciliation_flag === 'RECONCILIATION_REQUIRED';
    nodes.push({
      id,
      uri: `https://mignote.org/ontology/Indicator/${ind.code}`,
      label: `${ind.code}: ${ind.indicator.slice(0, 26)}${ind.indicator.length > 26 ? '…' : ''}`,
      moduleId: 'MOD_H',
      entityClass: 'Indicator',
      shape: 'indicator',
      component: ind.component,
      period: 'ALL',
      verificationStatus: hasConflict ? 'UNVERIFIED' : hasMissingDenom ? 'PROPOSED' : 'HISTORICAL',
      accessLevel: 'PUBLIC_AGGREGATE',
      sourceRef: ind.source_ref,
      validFrom: '2024-09-01',
      validTo: '2029-08-31',
      description: ind.indicator,
      attributes: {
        code: ind.code,
        baseline: ind.baseline,
        historicalActual: ind.historical_actual,
        year1Target: ind.year1_target,
        currentActual: ind.current_actual,
        unit: ind.unit,
        denominator: ind.denominator,
        flag: ind.reconciliation_flag ?? 'NONE',
      },
    });
    edges.push({
      id: `E-IND-TOC-${idx + 1}`,
      source: id,
      target: 'MEL-TOC',
      type: 'MEASURED_BY',
      description: `LogFrame indicator ${ind.code} tracks outcome performance under Theory of Change.`,
      validFrom: '2024-09-01',
      validTo: '2029-08-31',
      sourceRef: ind.source_ref,
      verificationStatus: hasConflict ? 'UNVERIFIED' : 'VERIFIED',
      accessLevel: 'PUBLIC_AGGREGATE',
      period: 'ALL',
      causalTier: 'STRUCTURAL',
    });
    if (idx < 3) {
      edges.push({
        id: `E-IND-SRI-${idx + 1}`,
        source: 'SRI-INDEX',
        target: id,
        type: 'HAS_INDICATOR',
        description: `Self-Reliance Index observation feeds indicator ${ind.code}.`,
        validFrom: '2024-09-01',
        validTo: '2029-08-31',
        sourceRef: ind.source_ref,
        verificationStatus: 'HISTORICAL',
        accessLevel: 'PUBLIC_AGGREGATE',
        period: 'ALL',
        causalTier: 'OBSERVED_ASSOCIATION',
      });
    }
  });

  // Hydrate key source evidence documents
  input.sourceDocuments.slice(0, 4).forEach((doc, idx) => {
    const id = `SRC-${doc.id}`;
    nodes.push({
      id,
      uri: `https://mignote.org/ontology/Evidence/${doc.id}`,
      label: doc.title.slice(0, 26) + (doc.title.length > 26 ? '…' : ''),
      moduleId: 'MOD_H',
      entityClass: 'EvidenceSource',
      shape: 'evidence',
      component: doc.component,
      period: doc.reporting_period.includes('2024') ? 'HISTORICAL' : 'CURRENT',
      verificationStatus: doc.approval_status === 'APPROVED' ? 'VERIFIED' : 'PROPOSED',
      accessLevel: 'PUBLIC_AGGREGATE',
      sourceRef: doc.id,
      validFrom: doc.upload_date,
      validTo: '2029-08-31',
      description: `${doc.doc_type} from ${doc.source_org} (${doc.reporting_period}).`,
      attributes: { sourceOrg: doc.source_org, docType: doc.doc_type, version: doc.version, status: doc.approval_status },
    });
    edges.push({
      id: `E-SRC-REP-${idx + 1}`,
      source: id,
      target: idx % 2 === 0 ? 'MEL-TOC' : 'MEL-REPORT',
      type: 'SUPPORTED_BY_EVIDENCE',
      description: `Provenance lineage linking ${doc.title} to results and donor reporting.`,
      validFrom: doc.upload_date,
      validTo: '2029-08-31',
      sourceRef: doc.id,
      verificationStatus: doc.approval_status === 'APPROVED' ? 'VERIFIED' : 'PROPOSED',
      accessLevel: 'PUBLIC_AGGREGATE',
      period: 'ALL',
      causalTier: 'GOVERNANCE',
    });
  });

  // Hydrate 4 pseudonymous sample households (strictly non-PII)
  input.households.slice(0, 4).forEach((hh, idx) => {
    const id = `SAMPLE-${hh.id}`;
    nodes.push({
      id,
      uri: `https://mignote.org/ontology/Household/${hh.id}`,
      label: `${hh.id} (${hh.subcity.split(' ')[0]})`,
      moduleId: 'MOD_C',
      entityClass: 'Household',
      shape: 'person',
      component: hh.component,
      period: hh.cohort === 'HIST_2024_2026' ? 'HISTORICAL' : 'CURRENT',
      verificationStatus: 'DEMO_DATA',
      accessLevel: 'RESTRICTED_PERSONAL',
      sourceRef: hh.source_ref,
      validFrom: hh.registration_date,
      validTo: '2029-08-31',
      description: `Pseudonymous demo household profile (${hh.displacement_status.replace('_', ' ')}). Zero direct PII exposed in graph.`,
      attributes: {
        ref: hh.reference_no,
        location: hh.subcity,
        cohort: hh.cohort ?? 'COHORT_2',
        status: hh.enrollment_status,
        sriScore: hh.sri_score,
        savingsEtb: hh.savings_etb,
        sector: hh.business_sector,
        riskTag: hh.risk_tag,
      },
    });
    edges.push({
      id: `E-HH-COH-${idx + 1}`,
      source: id,
      target: hh.cohort === 'HIST_2024_2026' ? 'COH-HIST' : 'COH-2',
      type: 'REGISTERED_IN',
      description: `Pseudonymous household membership in ${hh.cohort ?? 'COHORT_2'}.`,
      validFrom: hh.registration_date,
      validTo: '2029-08-31',
      sourceRef: hh.source_ref,
      verificationStatus: 'DEMO_DATA',
      accessLevel: 'RESTRICTED_PERSONAL',
      period: 'CURRENT',
      causalTier: 'STRUCTURAL',
    });
    edges.push({
      id: `E-HH-LIV-${idx + 1}`,
      source: id,
      target: 'LIV-ROADMAP',
      type: 'HAS_ROADMAP',
      description: `Assigned livelihood pathway: ${hh.pathway.replace('_', ' ')} (${hh.business_sector}).`,
      validFrom: hh.registration_date,
      validTo: '2029-08-31',
      sourceRef: hh.source_ref,
      verificationStatus: 'DEMO_DATA',
      accessLevel: 'RESTRICTED_PERSONAL',
      period: 'CURRENT',
      causalTier: 'LOGICAL_CONTRIBUTION',
    });
    edges.push({
      id: `E-HH-FIN-${idx + 1}`,
      source: id,
      target: hh.component === 'COMPONENT_1' ? 'FIN-VSLA-AA' : 'FIN-WEEG-DB',
      type: 'CONTRIBUTES_SAVINGS_TO',
      description: `Demo household savings participation (ETB ${hh.savings_etb.toLocaleString()}).`,
      validFrom: hh.registration_date,
      validTo: '2029-08-31',
      sourceRef: hh.source_ref,
      verificationStatus: 'DEMO_DATA',
      accessLevel: 'RESTRICTED_PERSONAL',
      period: 'CURRENT',
      causalTier: 'OBSERVED_ASSOCIATION',
    });
  });

  // Strictly segregated Protection Vault nodes — ONLY mounted for PROTECTION_OFFICER
  if (isProtectionOfficer) {
    input.protectionCases.slice(0, 3).forEach((pc, idx) => {
      const id = `VAULT-${pc.case_ref}`;
      nodes.push({
        id,
        uri: `https://vault.mignote.org/Case/${pc.case_ref}`,
        label: `Vault ${pc.case_ref}`,
        moduleId: 'MOD_F',
        entityClass: 'ConfidentialCaseRecord',
        shape: 'protection',
        component: pc.component,
        period: 'CURRENT',
        verificationStatus: 'VERIFIED',
        accessLevel: 'PROTECTED_VAULT',
        sourceRef: pc.case_ref,
        validFrom: pc.date_received,
        validTo: '2029-08-31',
        description: 'Segregated confidential case node (visible exclusively to Protection Officer).',
        attributes: {
          category: pc.category,
          severity: pc.severity,
          consentVerified: pc.consent_verified,
          status: pc.follow_up_status,
        },
      });
      edges.push({
        id: `E-VAULT-${idx + 1}`,
        source: id,
        target: 'PROT-GATE',
        type: 'HAS_CONSENT_RECORD',
        description: pc.consent_verified
          ? 'Informed consent verified; eligible for human-approved referral.'
          : 'Consent Hard Gate active; referral packet blocked.',
        validFrom: pc.date_received,
        validTo: '2029-08-31',
        sourceRef: pc.case_ref,
        verificationStatus: 'VERIFIED',
        accessLevel: 'PROTECTED_VAULT',
        period: 'CURRENT',
        causalTier: 'GOVERNANCE',
      });
    });
  }

  // Enforce least-privilege RBAC filtering on node/edge visibility
  const allowedNodes = nodes.filter((n) => {
    if (n.accessLevel === 'PROTECTED_VAULT' && !isProtectionOfficer) return false;
    if (input.role === 'DIRECTOR_DONOR' && n.accessLevel === 'RESTRICTED_PERSONAL') return false;
    return true;
  });
  const allowedNodeIds = new Set(allowedNodes.map((n) => n.id));
  const allowedEdges = edges.filter((e) => {
    if (!allowedNodeIds.has(e.source) || !allowedNodeIds.has(e.target)) return false;
    if (e.accessLevel === 'PROTECTED_VAULT' && !isProtectionOfficer) return false;
    if (input.role === 'DIRECTOR_DONOR' && e.accessLevel === 'RESTRICTED_PERSONAL') return false;
    return true;
  });

  return { nodes: allowedNodes, edges: allowedEdges };
}

// Undirected BFS Shortest Path Finder for Cross-Domain Path Explorer
export function findShortestPath(
  nodes: OntologyNode[],
  edges: OntologyEdge[],
  startId: string,
  endId: string,
  maxHops = 6,
  allowedEdgeTypes?: Set<string>
): { nodeIds: string[]; edges: OntologyEdge[] } | null {
  if (startId === endId) return { nodeIds: [startId], edges: [] };
  const nodeSet = new Set(nodes.map((n) => n.id));
  if (!nodeSet.has(startId) || !nodeSet.has(endId)) return null;

  const adj = new Map<string, Array<{ next: string; edge: OntologyEdge }>>();
  edges.forEach((edge) => {
    if (allowedEdgeTypes && allowedEdgeTypes.size > 0 && !allowedEdgeTypes.has(edge.type)) return;
    if (!nodeSet.has(edge.source) || !nodeSet.has(edge.target)) return;
    if (!adj.has(edge.source)) adj.set(edge.source, []);
    if (!adj.has(edge.target)) adj.set(edge.target, []);
    adj.get(edge.source)!.push({ next: edge.target, edge });
    adj.get(edge.target)!.push({ next: edge.source, edge });
  });

  const queue: Array<{ nodeId: string; path: string[]; edgePath: OntologyEdge[] }> = [
    { nodeId: startId, path: [startId], edgePath: [] },
  ];
  const visited = new Set<string>([startId]);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.edgePath.length >= maxHops) continue;
    for (const step of adj.get(curr.nodeId) ?? []) {
      if (visited.has(step.next)) continue;
      const nextPath = [...curr.path, step.next];
      const nextEdges = [...curr.edgePath, step.edge];
      if (step.next === endId) {
        return { nodeIds: nextPath, edges: nextEdges };
      }
      visited.add(step.next);
      queue.push({ nodeId: step.next, path: nextPath, edgePath: nextEdges });
    }
  }
  return null;
}

// K-Hop Neighborhood Extractor (1, 2, or 3 hops)
export function getNeighborhoodIds(
  centerId: string,
  edges: OntologyEdge[],
  hops: number
): Set<string> {
  const result = new Set<string>([centerId]);
  let frontier = new Set<string>([centerId]);
  for (let i = 0; i < hops; i++) {
    const next = new Set<string>();
    edges.forEach((e) => {
      if (frontier.has(e.source) && !result.has(e.target)) {
        result.add(e.target);
        next.add(e.target);
      }
      if (frontier.has(e.target) && !result.has(e.source)) {
        result.add(e.source);
        next.add(e.source);
      }
    });
    frontier = next;
    if (frontier.size === 0) break;
  }
  return result;
}

export const INITIAL_SCHEMA_CLASSES: SchemaClassEntry[] = [
  { id: 'CLS-01', name: 'Project', parentClass: 'owl:Thing', moduleId: 'MOD_A', cardinalityHint: '1', accessLevel: 'PUBLIC_AGGREGATE', standardMapping: 'org:Organization', attributes: ['id', 'title', 'country', 'validFrom', 'validTo'], definition: 'Top-level Mignote programme wrapper uniting Component 1 and Component 2.', status: 'APPROVED' },
  { id: 'CLS-02', name: 'ImplementingPartner', parentClass: 'org:Organization', moduleId: 'MOD_A', cardinalityHint: '2', accessLevel: 'PUBLIC_AGGREGATE', standardMapping: 'org:FormalOrganization', attributes: ['partnerCode', 'component', 'city', 'budgetEur'], definition: 'Authorized implementing NGO (EOTC-DICAC or JeCCDO).', status: 'APPROVED' },
  { id: 'CLS-03', name: 'Household', parentClass: 'foaf:Group', moduleId: 'MOD_C', cardinalityHint: '1,171 hist / 1,000+ target', accessLevel: 'RESTRICTED_PERSONAL', standardMapping: 'mignote:PseudonymousUnit', attributes: ['householdId', 'cohort', 'displacementStatus', 'sriScore', 'riskTag'], definition: 'Pseudonymous household unit tracked separately from individual members.', status: 'APPROVED' },
  { id: 'CLS-04', name: 'SelfRelianceIndex', parentClass: 'skos:ConceptScheme', moduleId: 'MOD_D', cardinalityHint: '12 domains (8 active)', accessLevel: 'PUBLIC_AGGREGATE', standardMapping: 'mignote:SRIAssessment', attributes: ['domainCode', 'configured', 'score', 'evidenceRef'], definition: 'Configurable self-reliance measurement framework with 4 domains awaiting official instrument.', status: 'APPROVED' },
  { id: 'CLS-05', name: 'WEEG', parentClass: 'org:OrganizationalUnit', moduleId: 'MOD_E', cardinalityHint: 'Federated under 4 CBO unions', accessLevel: 'INTERNAL', standardMapping: 'mignote:SavingsGroup', attributes: ['groupCode', 'cboUnion', 'membersCount', 'totalSavingsEtb', 'repaidEtb'], definition: 'Women Economic Empowerment Group operating savings and revolving loans.', status: 'APPROVED' },
  { id: 'CLS-06', name: 'ConfidentialCaseRecord', parentClass: 'vault:ProtectedEntity', moduleId: 'MOD_F', cardinalityHint: 'Segregated', accessLevel: 'PROTECTED_VAULT', standardMapping: 'vault:SafeguardingCase', attributes: ['caseRef', 'category', 'severity', 'consentVerified'], definition: 'Segregated case record visible solely to Protection/Gender Officers.', status: 'APPROVED' },
  { id: 'CLS-07', name: 'Indicator', parentClass: 'qb:MeasureProperty', moduleId: 'MOD_H', cardinalityHint: '13 Annex V indicators', accessLevel: 'PUBLIC_AGGREGATE', standardMapping: 'mignote:LogFrameIndicator', attributes: ['code', 'definition', 'baseline', 'target', 'actual', 'denominator', 'verificationStatus'], definition: 'Results framework indicator linked to source evidence and reporting periods.', status: 'APPROVED' },
  { id: 'CLS-08', name: 'AIAgent', parentClass: 'prov:SoftwareAgent', moduleId: 'MOD_J', cardinalityHint: '5 core agents', accessLevel: 'INTERNAL', standardMapping: 'prov:SoftwareAgent', attributes: ['agentId', 'model', 'version', 'outputType', 'requiresHumanApproval'], definition: 'Specialized server-side AI agent producing schema-validated proposals.', status: 'APPROVED' },
];

export const INITIAL_SCHEMA_RELATIONS: SchemaRelationEntry[] = [
  { id: 'REL-01', type: 'FUNDED_BY', domain: 'Project', range: 'Donor', moduleId: 'MOD_A', cardinality: 'N:1', description: 'Connects project or budget to funding source.', accessLevel: 'PUBLIC_AGGREGATE', status: 'APPROVED' },
  { id: 'REL-02', type: 'IMPLEMENTED_BY', domain: 'Project', range: 'ImplementingPartner', moduleId: 'MOD_A', cardinality: '1:N', description: 'Assigns component execution to EOTC-DICAC or JeCCDO.', accessLevel: 'PUBLIC_AGGREGATE', status: 'APPROVED' },
  { id: 'REL-03', type: 'REGISTERED_IN', domain: 'Household', range: 'HouseholdCohort', moduleId: 'MOD_C', cardinality: 'N:1', description: 'Separates historical (2024–2026) vs. new (2026–2029) cohorts.', accessLevel: 'RESTRICTED_PERSONAL', status: 'APPROVED' },
  { id: 'REL-04', type: 'HAS_ROADMAP', domain: 'Household', range: 'LivelihoodRoadmap', moduleId: 'MOD_D', cardinality: '1:N', description: 'Links household to mentorship-supported economic pathway.', accessLevel: 'INTERNAL', status: 'APPROVED' },
  { id: 'REL-05', type: 'IMPROVES_SELF_RELIANCE', domain: 'Microenterprise', range: 'SelfRelianceIndex', moduleId: 'MOD_D', cardinality: 'N:M', description: 'Observed association / contribution toward SRI improvement.', accessLevel: 'PUBLIC_AGGREGATE', status: 'APPROVED' },
  { id: 'REL-06', type: 'CONTRIBUTES_SAVINGS_TO', domain: 'Household', range: 'VSLA | WEEG', moduleId: 'MOD_E', cardinality: 'N:M', description: 'Records auditable participation in community savings.', accessLevel: 'INTERNAL', status: 'APPROVED' },
  { id: 'REL-07', type: 'HAS_CONSENT_RECORD', domain: 'ProtectionService', range: 'ConsentPolicy', moduleId: 'MOD_F', cardinality: '1:1', description: 'Mandatory Consent Hard Gate before external referrals.', accessLevel: 'PROTECTED_VAULT', status: 'APPROVED' },
  { id: 'REL-08', type: 'SUPPORTED_BY_EVIDENCE', domain: 'Indicator', range: 'EvidenceSource', moduleId: 'MOD_H', cardinality: 'N:M', description: 'PROV-O lineage tying reported values back to primary documents.', accessLevel: 'PUBLIC_AGGREGATE', status: 'APPROVED' },
  { id: 'REL-09', type: 'AFFECTED_BY_INFLATION', domain: 'ProjectBudget', range: 'FinancialRisk', moduleId: 'MOD_I', cardinality: 'N:M', description: 'Links EUR/ETB budgets to inflation erosion monitoring.', accessLevel: 'INTERNAL', status: 'APPROVED' },
  { id: 'REL-10', type: 'REQUIRES_APPROVAL', domain: 'AIAgent', range: 'HumanCheckpoint', moduleId: 'MOD_J', cardinality: 'N:1', description: 'Hard rule preventing silent mutations by AI agents.', accessLevel: 'PUBLIC_AGGREGATE', status: 'APPROVED' },
];

export const STANDARDS_ARTIFACTS = {
  rdfTurtle: `@prefix mignote: <https://mignote.org/ontology/> .
@prefix owl:     <http://www.w3.org/2002/07/owl#> .
@prefix rdfs:    <http://www.w3.org/2000/01/rdf-schema#> .
@prefix xsd:     <http://www.w3.org/2001/XMLSchema#> .
@prefix prov:    <http://www.w3.org/ns/prov#> .
@prefix org:     <http://www.w3.org/ns/org#> .
@prefix skos:    <http://www.w3.org/2004/02/skos/core#> .
@prefix dct:     <http://purl.org/dc/terms/> .
@prefix geo:     <http://www.opengis.net/ont/geosparql#> .

mignote:Ontology a owl:Ontology ;
  dct:title "Mignote AI Enterprise Ontology (Ethiopia)" ;
  dct:creator "Mignote Project Coordination Unit" ;
  owl:versionInfo "1.0.0" .

# Core Classes
mignote:Project a owl:Class ; rdfs:subClassOf org:Organization .
mignote:ImplementingPartner a owl:Class ; rdfs:subClassOf org:FormalOrganization .
mignote:Household a owl:Class ; rdfs:comment "Pseudonymous unit; PII strictly segregated." .
mignote:SelfRelianceIndex a owl:Class ; rdfs:subClassOf skos:ConceptScheme .
mignote:SRIDomain a owl:Class ; rdfs:subClassOf skos:Concept .
mignote:WEEG a owl:Class ; rdfs:subClassOf org:OrganizationalUnit .
mignote:Indicator a owl:Class .
mignote:EvidenceSource a owl:Class ; rdfs:subClassOf prov:Entity .
mignote:AIAgent a owl:Class ; rdfs:subClassOf prov:SoftwareAgent .
mignote:HumanApprovalGate a owl:Class ; rdfs:subClassOf prov:Activity .

# Core Object Properties
mignote:fundedBy a owl:ObjectProperty ; rdfs:domain mignote:Project ; rdfs:range org:Organization .
mignote:implementedBy a owl:ObjectProperty ; rdfs:domain mignote:Project ; rdfs:range mignote:ImplementingPartner .
mignote:registeredIn a owl:ObjectProperty ; rdfs:domain mignote:Household ; rdfs:range mignote:HouseholdCohort .
mignote:supportedByEvidence a owl:ObjectProperty ; rdfs:domain mignote:Indicator ; rdfs:range mignote:EvidenceSource .
mignote:requiresApproval a owl:ObjectProperty ; rdfs:domain mignote:AIAgent ; rdfs:range mignote:HumanApprovalGate .

# Concrete Instances (Period-Separated!)
mignote:Budget_HIST_2024_2026 a mignote:ProjectBudget ;
  mignote:amountEur 2100000 ;
  mignote:validFrom "2024-09-01"^^xsd:date ;
  mignote:validTo   "2026-08-31"^^xsd:date ;
  mignote:verificationStatus "HISTORICAL" .

mignote:Budget_NEW_2026_2029 a mignote:ProjectBudget ;
  mignote:amountEur 2900000 ;
  mignote:c1AllocationEur 2175000 ;
  mignote:c2AllocationEur 725000 ;
  mignote:validFrom "2026-09-01"^^xsd:date ;
  mignote:validTo   "2029-08-31"^^xsd:date ;
  mignote:verificationStatus "VERIFIED" .`,

  shaclShapes: `@prefix sh:      <http://www.w3.org/ns/shacl#> .
@prefix mignote: <https://mignote.org/ontology/> .
@prefix xsd:     <http://www.w3.org/2001/XMLSchema#> .

# Enforce Period Separation & Mandatory Denominator for Verified Indicators
mignote:IndicatorShape a sh:NodeShape ;
  sh:targetClass mignote:Indicator ;
  sh:property [
    sh:path mignote:indicatorCode ;
    sh:minCount 1 ;
    sh:datatype xsd:string ;
    sh:pattern "^IN-(C1|C2)-[0-9]{2}$" ;
  ] ;
  sh:property [
    sh:path mignote:supportedByEvidence ;
    sh:minCount 1 ;
    sh:message "Every verified indicator must link to at least one EvidenceSource." ;
  ] ;
  sh:property [
    sh:path mignote:validFrom ;
    sh:minCount 1 ;
    sh:datatype xsd:date ;
  ] .

# Enforce Consent Hard Gate on Protection Referrals (Vault Partition)
mignote:ProtectionReferralShape a sh:NodeShape ;
  sh:targetClass mignote:ProtectionReferral ;
  sh:property [
    sh:path mignote:consentVerified ;
    sh:hasValue true ;
    sh:message "CONSENT HARD GATE: Referral blocked without documented survivor consent." ;
  ] ;
  sh:property [
    sh:path mignote:authorizedOfficer ;
    sh:minCount 1 ;
    sh:message "Human Protection Officer sign-off is required." ;
  ] .

# Enforce No Silent Mutation by AI Agents
mignote:AIAgentOutputShape a sh:NodeShape ;
  sh:targetClass mignote:AgentOutput ;
  sh:property [
    sh:path mignote:requiresHumanApproval ;
    sh:hasValue true ;
  ] .`,

  neo4jCypher: `// Recommended Primary Operational Store: Neo4j 5 Property Graph
// (Exportable to RDF/SHACL via n10s / Neosemantics for semantic interoperability)

CREATE CONSTRAINT hh_id IF NOT EXISTS FOR (h:Household) REQUIRE h.id IS UNIQUE;
CREATE CONSTRAINT ind_code IF NOT EXISTS FOR (i:Indicator) REQUIRE i.code IS UNIQUE;
CREATE CONSTRAINT src_id IF NOT EXISTS FOR (s:EvidenceSource) REQUIRE s.id IS UNIQUE;
CREATE CONSTRAINT agent_id IF NOT EXISTS FOR (a:AIAgent) REQUIRE a.id IS UNIQUE;

// 1. Trace Household -> WEEG -> Business -> SRI -> Graduation -> Indicator
MATCH path = (h:Household {component: 'COMPONENT_2'})
  -[:CONTRIBUTES_SAVINGS_TO]->(w:WEEG)
  -[:RECEIVES_STARTUP_CAPITAL]->(b:Microenterprise)
  -[:IMPROVES_SELF_RELIANCE]->(s:SelfRelianceIndex)
  -[:CONTRIBUTES_TO_GRADUATION]->(g:GraduationMilestone)
  -[:CONTRIBUTES_TO]->(imp:Impact)
RETURN path LIMIT 25;

// 2. Detect Orphaned Indicators Missing Evidence (Knowledge Gap Detection)
MATCH (i:Indicator)
WHERE NOT (i)-[:SUPPORTED_BY_EVIDENCE]->(:EvidenceSource)
   OR i.denominator IS NULL
RETURN i.code, i.indicator, i.verificationStatus AS gap_status;

// 3. Enforce Period Separation on Financial Rollups
MATCH (b:ProjectBudget)-[:ALLOCATED_TO]->(p:ImplementingPartner)
WHERE b.validFrom >= date('2026-09-01')
RETURN p.name, b.amountEur, b.validFrom, b.validTo;`,

  sparqlQueries: `PREFIX mignote: <https://mignote.org/ontology/>
PREFIX prov:    <http://www.w3.org/ns/prov#>

# 1. All Indicators Missing Verified Evidence (PROV-O Lineage Check)
SELECT ?code ?label ?status
WHERE {
  ?ind a mignote:Indicator ;
       mignote:indicatorCode ?code ;
       rdfs:label ?label ;
       mignote:verificationStatus ?status .
  FILTER NOT EXISTS { ?ind mignote:supportedByEvidence ?ev . }
}

# 2. Trace Budget Allocation to Implementing Partners (New Cycle Only)
SELECT ?partner ?amountEur ?validFrom ?validTo
WHERE {
  mignote:Budget_NEW_2026_2029 mignote:allocatedTo ?partner ;
                               mignote:amountEur ?amountEur ;
                               mignote:validFrom ?validFrom ;
                               mignote:validTo ?validTo .
}`,

  implementationRoadmap: [
    { phase: 'Phase 1 · Weeks 1–4', title: 'Core Governance & Controlled Vocabularies', scope: 'Finalize official 12 SRI domains (fill remaining 4), confirm C2 3-year target, verify differential loan repayment policy, publish OWL 2 v1.0 & SKOS terms.' },
    { phase: 'Phase 2 · Weeks 5–8', title: 'Primary Neo4j Graph & SHACL Ingestion', scope: 'Deploy Neo4j 5 property graph as primary operational store, enforce unique IDs, ingest historical 2024–2026 snapshot in read-only partition, run SHACL gates on intake.' },
    { phase: 'Phase 3 · Weeks 9–12', title: 'Segregated Vault & ABAC Enforcement', scope: 'Deploy separate encrypted Protection Vault partition with role/attribute claims (JWT/OIDC), server-side PII redaction, Consent Hard Gate, and immutable audit streams.' },
    { phase: 'Phase 4 · Weeks 13–16', title: 'PROV-O Lineage, RDF Export & AI Grounding', scope: 'Enable n10s RDF/Turtle/SPARQL export for donor transparency, wire live GraphRAG grounding for all 5 Mignote AI agents with mandatory human approval queues.' },
  ],
};
