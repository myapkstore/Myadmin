# DJM Services: handoff for the next phase
Dated 11 December 2026. Read with DJM_Services_Multiuser_System_Specification.md ("spec").

## Current state
Next.js static export + Capacitor (admin and shareholder APKs) + Supabase. One owner per workspace.
Because the export is static, **all permissions must be enforced in Postgres** (RLS and functions).

Phase 1 is written but **not tested or built**: `supabase/phase1_integrity.sql` plus edits to
`components/crud.tsx`, `components/auth.tsx`, `app/page.tsx`, `app/cash-flow/page.tsx`.
Do not re-run older SQL files afterwards: they can restore old grants and functions.

## Test first (on a database copy)
- [ ] Script runs, and runs a second time, without errors; app and both APKs build
- [ ] Add, edit and delete income, expense, payout and transfer; each appears in `audit_log`
- [ ] Changing a paid amount is refused; pending to paid still works
- [ ] Deleting a linked transfer returns its payout to Planned
- [ ] A new transfer after a deletion gets a new receipt number
- [ ] Closing balance of one month equals opening balance of the next
- [ ] One owner cannot read or void another owner's records
- [ ] Public sign-up is off in Supabase

## Phase 1b: finish the fixes
- Freeze historical shares: store pool % and each shareholder % with an effective date, or close periods
  with a snapshot. Update `shareholder_summary` to use it (spec 4.4).
- Audit log screen (read-only). Ask for a reason when voiding.
- Replace shareholder matching by email with a one-time link to `user_id`.

## Phase 2: access control (spec 2)
- Tables: `workspaces`, `memberships`, `roles`, `permissions` (module + view/create/edit/approve/delete/export,
  optional branch, scope and expiry).
- One `has_permission()` function used by every RLS policy; default deny.
- Add `workspace_id` to all records and migrate each current `owner_id` to a workspace.
- Done when tests show each role can reach only what it was granted.

## Phase 3: central ledger (spec 12)
Accounts (cash, bank, GCash), funds (including locked and reserved), balanced journal entries,
reversal entries. Migrate income, expenses and transfers; reconcile totals before switching.

## Phase 4: approvals and money rules (spec 3, 4.4, 4.5, 5)
Versioned workflows, no self-approval, withdrawals, distribution rules, reserves, budgets.

## Phase 5: business modules (spec 6 to 9)
Branches and transfers, procurement, inventory, assets, receivables, payables, loans, documents.

## Phase 6: protection and resilience (spec 4.6 to 4.14, 10, 11)
Heir, estate and guardianship features need review by a Philippine lawyer first.
Security, backups and offline sync should not all wait: take backups from now on.

## Deferred
Keep the items in spec section 13 out of scope until approved.

## Decisions needed from the owner
1. Who are the users and roles at launch, and how many branches?
2. Approval thresholds, reserve target and allocation percentages?
3. Were past profit-share payouts also entered as expenses?
