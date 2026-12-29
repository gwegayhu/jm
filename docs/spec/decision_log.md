# Decision Log — Mignote AI Phase 2

| ID | Date | Topic | Decision | Status | Owner |
|---|---|---|---|---|---|
| DEC-001 | 2026-12-25 | Persistence (Interim) | Use portable atomic JSON (`core_store.json`), AES-256-GCM vault (`vault_store.enc`), and SHA-256 hash-chained audit log (`audit_log.jsonl`) until legal hosting approval under Ethiopia Proclamation No. 1321/2024. | Active | Product Owner / Legal Pending |
| DEC-002 | 2026-12-25 | Auth & Password Policy | All 10 seeded accounts use salted `scrypt` hashes, username/email login, and `must_change_password: true` on temporary passwords. | Active | Product Owner |
| DEC-003 | 2026-12-26 | `SYSTEM_ADMIN` Access | Kept full admin access (audit-logged) per prior explicit turn; flagged conflict with §40 (`user accounts only` + break-glass) for final sign-off before any real personal data enters the system. | **Open Safeguard Review** | Product Owner / Safeguarding |
| DEC-004 | 2026-12-26 | Minimum CBCM in Release 1.1 | Implemented §50 adjustment pulling minimum CBCM complaint intake & anti-retaliation routing into Release 1.1 alongside Release 1 security foundations. | Active | Release 0 Audit Approval |
| DEC-005 | 2026-12-26 | Brand Emblem | Integrated official JeCCDO logo image (`/public/assets/aistudio/image_5c0f0a61.png`) while retaining royal blue + orange (`#0057B8` / `#F58220`) pending §25 gold confirmation. | Active | Release 0 Audit Approval |
| DEC-006 | 2026-12-26 | Savings Group Terminology | Product owner confirmed the programme uses **WEEG only** (Women Economic Empowerment Groups), not VSLA. Replaced all VSLA terminology and group types across UI, seed data, ontology, and browser-storage migrations while leaving archived verbatim spec documents unedited per §33.1. | Active | Product Owner |
