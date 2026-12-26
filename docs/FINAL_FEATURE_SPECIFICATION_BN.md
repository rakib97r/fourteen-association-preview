# FOURTEEN ASSOCIATION — Final Feature Specification
Version: 1.0
Date: 2026-12-26
Target: Preview repository only (rakib97r/fourteen-association-preview)

## Product principles
- Separate Treasurer and Member experiences; least-privilege access.
- Supabase is the source of truth. Browser-only calculations are presentation, never authoritative accounting.
- Preserve legacy records and append-only audit history. Correct financial entries with reversals, not hard deletion.
- No Push Notifications. In-app notices remain.
- Never modify the original repository during preview development.
- All financial writes must be atomic, idempotency-aware, and permission-checked server-side.
- A member can see only their own personal records; published organization-wide summaries and investment register are read-only to members.

## Treasurer modules
1. Member management: full member profile, unique member number, contact/address, photo/signature/documents, nominee, status, linked login, Treasurer-assigned association designation (e.g. সভাপতি, সাধারণ সম্পাদক, কোষাধ্যক্ষ; default সাধারণ সদস্য), profile requests, membership timeline. The logged-in member sees the saved designation beside their name automatically.
2. Share management: current share and effective-dated share history; retroactive dues recalculation from association start date (May 2026) when share changes; retain previous values and audit reason.
3. Member replacement: one atomic Treasurer-approved workflow. New member is created and linked to outgoing member. New member pays the outgoing member directly an amount exactly equal to the outgoing member's cumulative deposited contribution (calculation excludes reversed/cancelled payments). This settlement is not a new association deposit or income. Transfer the complete membership position: share count/value, dues history and unpaid arrears, advance balance, fine assessments and fine payment/allocation history, membership effective date and other member-linked balances. Do not erase source history; store immutable replacement event with outgoing/incoming member IDs, payment proof, amount, effective date, snapshot, and actor. Outgoing account becomes replaced/closed; new member becomes active. Prevent self-replacement, duplicate active replacements, and replacement of a non-active member. All FK reassignment/history continuity must happen in a single database transaction. The incoming member must never inherit the outgoing member's login credentials.
4. Deposit ledger: amount, date, method, reference, notes, receipt; FIFO allocation to oldest unpaid monthly dues; excess is advance; optional category; duplicate-reference safeguards; reversal with audit.
5. Monthly dues: generated monthly from effective share history; May 2026 start; partial payments and month-wise allocation; arrears and advance shown separately.
6. Fine ledger: separate from dues and member deposits; 5% rule based on configured original/current share basis as the association's approved policy; monthly assessments, pause flag, payments and allocations; reversal/audit.
7. Fund accounting: cash/bank opening balances, member contribution flows, other income, expenses, transfers, reversals, reconciliation. Avoid counting the same member deposit or investment return twice.
8. Investment register: type, counterparty/institution, principal, dates/maturity, expected return, status, supporting reference; investment movement ledger for additional investment, principal return, realized profit and loss. Expected returns are not realized profit.
9. Dividend management: total realized investment profit is accumulated automatically whenever Treasurer records an actual investment-profit receipt. At that same receipt entry, Treasurer selects the shareable portion; it cannot exceed the profit actually received. Both totals are updated atomically and audited. Expected returns, principal returns, new investment transfers and losses are not counted as realized profit or shareable dividend. Members' dividend entitlement is computed automatically from the accumulated shareable amount and applicable share ratio.
10. Capital distribution control: Treasurer maintains the approved distributable capital amount separately from total fund/cash/investment. Member capital entitlement = approved distributable capital × member share / total eligible shares. This is an estimate/statement, not a promise of immediate cash payout.
11. Member investment and entitlement view: read-only. Show public investment list/details and published organization totals (capital, total earned profit, distributable profit, retained profit); show only the logged-in member's shares, ratio, capital entitlement, profit entitlement and estimated total entitlement. Members cannot create/edit/delete investment or profit/capital controls.
12. Income/expense and reports: date-range reports, category summaries, cash-flow, investment movement, dues, payment, arrears, advance, fine, member replacement, profit/capital allocation, export/print.
13. Notices: Treasurer publishes in-app notices; members read published notices. No push or background notification service.
14. Audit log: actor, action, table/entity, timestamp, before/after values, reason; Treasurer-only.
15. Settings: association identity, financial policy parameters, effective dates, share/dues/fine rules, permissions and report settings. Personal app settings are separate: Bangla/English language preference with a runtime translation dictionary and MutationObserver for dynamically rendered UI text; the dictionary must be expanded as new labels and modules are added, Light/Dark/System theme, text size, compact display, reduced motion, backup shortcut, and app version. Personal preferences are stored per logged-in email on the current device; cross-device cloud sync is not yet implemented.
16. Backup/restore: complete validated JSON backup, checksum, preview, duplicate detection, atomic import, import summary and rollback on failure; preserve raw legacy backup and compatible members/payments/share history/fines/nominees/investments/fund transactions/audit data.

## Member dashboard
- My profile and membership information (read-only; edits via request).
- My dues, deposits, FIFO allocations, arrears and advance.
- My fines and fine payment history.
- Investment and Entitlement (read-only): organization investment register; organization capital/realized-profit/shareable-dividend summary; only own share ratio, capital entitlement, dividend entitlement and estimated total.
- Notices, profile/nominee requests, account queries.
- Never expose another member's identity-linked or financial records.

## Accounting definitions
- Total fund = member deposits + other income + realized investment profit − expenses − investment losses. Transfers from cash to investments reduce cash only, not total fund. Expected investment profit is excluded from total fund.
- Member deposits are capital/contribution liabilities or member capital according to the association's approved accounting policy; they are not automatically profit.
- Investment principal is an asset transfer, not expense or profit.
- Principal returned is a cash/asset transfer, not income.
- Expected investment return is not included in total fund or realized profit.
- Realized investment profit/loss is recognized only when received/confirmed and must not be duplicated in other income.
- Total earned profit is a Treasurer-controlled, reconciled net figure, with audit and supporting breakdown.
- Distributable profit is a separately Treasurer-approved subset of total earned profit.
- Distributable capital is a separately approved amount; do not infer it from cash balance alone.
- Member estimate = distributable capital share + distributable profit share. Show as estimate, with calculation date and policy note.
- Define eligible share denominator and effective date consistently; historical snapshots must not silently change after later share changes.

## Security and reliability
- Enforce RLS for every table and RPC authorization for every financial mutation.
- Member-facing RPCs derive member ID from verified auth identity; ignore caller-supplied member IDs for own-account queries.
- Investment/profit/capital public-to-members data is read-only; personal entitlements are scoped to the current member.
- Use transactions and row locks for payments, allocations, replacement, profit settings and reversals.
- Add uniqueness/idempotency constraints where duplicate operations are possible.
- Use append-only audit/replacement history and reversal records.
- Do not allow direct client writes to ledger tables.
- Mobile-first UI, reliable Android Back navigation, clear errors, loading/empty states.
- Offline mode is read-only cache until conflict-safe write synchronization is deliberately designed.

## Implementation gates
A feature is not complete merely because a screen exists. It must have:
1. schema and constraints;
2. RLS and RPC authorization;
3. atomic accounting operation;
4. member/Treasurer UI;
5. audit and reversal path;
6. automated tests for normal, edge and unauthorized cases;
7. verified preview deployment.

## Known current-state audit (2026-12-26)
- Dedicated deposit/payment and dues/fine SQL ledgers exist.
- Operational fund and investment tables/RPCs exist, with an investment movement ledger.
- A member statement RPC exists.
- Generic association_records screens still act as supporting records and are not authoritative financial ledgers.
- Member replacement UI and atomic SQL workflow have been added in v8; live operation remains blocked until v8 is applied and tested against a test member.
- Treasurer-controlled total/distributable profit and distributable capital settings, history, and member entitlement RPC/UI have been added in v7; live operation remains blocked until v7 is applied.
- Member-facing read-only investment register and personal entitlement view have been added; verify RLS/RPC behavior after applying v7.
- Some generic income/expense/profit-loss screens still need to be routed to authoritative ledgers and reports.
- Push client/service-worker integration is absent from active application files; v6 forward cleanup is provided for the already-applied v5 database objects.
- Existing migration v5 for push subscriptions was applied by the owner and must be retired by a forward cleanup migration; do not rewrite migration history.

## Delivery order
A. Remove abandoned Push infrastructure from the active app and apply cleanup migration.
B. Finalize accounting model, share denominator/effective-date rules and test cases.
C. Implement member replacement transaction and history.
D. Implement Treasurer profit/capital controls and member read-only entitlement view.
E. Complete operational fund/investment/member-facing views and financial reports.
F. Complete role/RLS audit, backup/restore validation, mobile UX and automated end-to-end tests.
G. Publish Preview only after all gates pass; production repository remains untouched until explicit approval.
