# Supabase setup — next migrations

The project owner confirmed that migration v5 (Web Push subscription setup) was already run. Do not run v5 again.

Run these SQL files in the Supabase SQL Editor, in this exact order:

1. `20261226_v6_retire_web_push.sql` — removes the abandoned Push subscription table and its two RPC functions. It does not delete member or financial records.
2. `20261226_v7_profit_distribution_and_member_entitlement.sql` — adds Treasurer-controlled total/distributable profit and distributable capital, an audit history, and a member-only read RPC for investment details and personal entitlement.
3. `20261226_v8_member_replacement.sql` — adds the Treasurer-only replacement workflow, exact settlement check, full financial-ledger transfer, and immutable replacement snapshots.\n4. `20261226_v9_automatic_dividend_accounting.sql` — adds a shareable-profit amount to each realized investment-profit receipt and automatically accumulates total realized profit and its distributable portion.

Open each file from the repository and paste its complete contents into a new SQL Editor query, then run it before proceeding to the next file.

Important:
- These are forward migrations. Do not delete or rewrite migrations already applied.
- The v7 and v8 UI is in the Preview app, but it will show a database-function/table error until these migrations have been applied successfully.
- The replacement workflow calculates the required settlement from uncancelled legacy payments plus the current dedicated payment ledger. Treasurer must verify the displayed total and settlement evidence before approval.
- Replacement transfers the existing member-linked ledgers; the incoming member's settlement is recorded in the replacement register and is not added as a second member contribution.
- Test with a non-production/test member first. Never test a replacement against a real member until the Preview database backup has been taken and the financial totals have been checked.
- The original repository is not modified.
\n\nDividend accounting behavior (v9): when Treasurer records a transaction of type “বাস্তব লাভ গ্রহণ” in Investment Management, the form asks how much of that received profit is shareable. The received profit and shareable amount are accumulated automatically in Dividend Management. The shareable amount cannot exceed the actual profit received. Principal returns, new investments, and losses do not count as profit.\n

## New required migration — 27 December 2026

After the previously listed migrations have been applied, run `supabase/migrations/20261227_v23_field_level_member_profile_approval.sql` in the Supabase SQL Editor. This updates the existing Treasurer approval RPC so new member profile requests update only the exact field in that request. Legacy full-profile requests remain supported for compatibility. The application will submit one request per changed field and will show each field separately in the Treasurer review list.


## New required migration — 27 December 2026 (v24)

After applying v23, run `supabase/migrations/20261227_v24_officer_readonly_roles_and_public_summary.sql` in the Supabase SQL Editor. This adds the read-only officer roles (President, General Secretary, Advisor), grants those roles SELECT-only access to the organization-wide member and financial ledgers, adds a Treasurer-only user-role directory/assignment RPC, and adds an aggregate-only organization summary for ordinary members. It also updates the member statement RPC so officers can inspect a selected member statement without the RPC generating or changing monthly dues as a side effect.

To assign an officer account, the person first creates an account using their own email and verifies it. The Treasurer then opens “দায়িত্বশীল অ্যাকাউন্ট” in the app and assigns President, General Secretary, or Advisor. Until assigned, the account remains an ordinary member. The Treasurer account itself cannot be downgraded from this screen.

The v24 migration also makes member documents and member-replacement history visible to read-only officers, while preventing officers from uploading profile photos or changing official signatures. The Treasurer remains the only account allowed to update those records.


### New required migration — 27 December 2026 (v25)

Run `supabase/migrations/20261227_v25_payment_history_corrections_and_member_financial_summary.sql` after v24. It adds a Treasurer-only payment correction RPC. Corrections preserve before/after values in `association_audit_events` and rebuild monthly-dues allocations for the affected member(s) using FIFO order; fines remain separate. It also adds a Treasurer-only member financial summary RPC for profile views. Do not test corrections against real payments until a database backup has been taken; verify one test member's payment allocations, arrears and advance after applying.


### New required migration — 27 December 2026 (v26)

Run `supabase/migrations/20261227_v26_complete_ledger_history_and_corrections.sql` after v25. It adds Treasurer-only correction RPCs for fund income/expenses, investment movements, fine assessments and fine payments. Fine payment allocations are rebuilt separately from monthly dues. Audit triggers record new entries and before/after values for future edits in the fund, investment, fine and payment ledgers. Existing historical entries remain visible in their ledger screens; events that happened before the audit triggers existed cannot be reconstructed retroactively.

After applying v25 and v26, test using a small test transaction or a backed-up test account first. Check that fund totals, investment cash/principal, distributable profit, fine balances and FIFO allocations remain correct before correcting real records.
