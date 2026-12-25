# FOURTEEN ASSOCIATION — Preview

## Live preview
https://rakib97r.github.io/fourteen-association-preview/

## Current app foundation
- Treasurer and Member login roles.
- Separate full-screen feature navigation with browser/Android Back support.
- Member list and profile management screen.
- Member self-registration and verified-email profile matching.
- Private member-file read access for the matching verified member.
- Generic operational record workspace for feature modules.
- Member profile and nominee requests; Treasurer approval/rejection.
- Member-wide notices.
- Audit events for changes to operational module records.
- PWA manifest, app icon and service-worker shell cache.

## Supabase migration
The legacy backup-import migration was already applied during the earlier setup.

For the new login/profile access and module workspace foundation, run this ONE consolidated SQL file in Supabase SQL Editor:

`supabase/migrations/20261225_complete_app_foundation.sql`

It combines the member self-registration/profile access migration and the module records/audit migration. Do not run the two component migrations separately if you run the consolidated file.

## Important implementation boundary
The new generic module workspace stores operational notes, requests, settings and supporting records in `association_records`. It does not yet post official money movements to the existing payment, monthly dues, fines, fund or investment ledgers. The app deliberately labels these as supporting records so they cannot be mistaken for reconciled accounting entries. Dedicated ledger workflows, allocation rules, report calculations and full end-to-end testing remain required before production use.

## Safety
- The original `fourteen-association` repository is not modified.
- This preview repository is the development target.
- Never put a Supabase service-role/secret key in browser files.
