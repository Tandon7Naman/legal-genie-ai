# Shared firm workspace and real Team page (roadmap items 6 and 7)

## What already exists (checked today)
Several of the brief's "facts" are out of date. Earlier work in this project already went live:
- Tables `firms`, `firm_members` (owner/admin/member, one firm per user) and `firm_invites` (hashed token, optional email, expiry, revoked_at) exist. Users can read them but cannot write to them directly; every change goes through server functions.
- `cases` and `clients` have a nullable `firm_id`. Their policies were already replaced with firm-aware ones (`can_view_record`, `can_edit_record`). Admin "view all" policies are still in place.
- Hearings, tasks, case notes and communication logs follow their parent through `can_access_case` and `can_access_client`.
- These server functions exist: `create_firm` (law_firm, organization or admin only; one firm per user), `create_firm_invite`, `redeem_firm_invite` (locks the firm row and checks the 10-seat cap), `remove_firm_member`, `set_firm_member_role`, `revoke_firm_invite` and `get_my_firm_roster`.
- `invoices`, `documents` and `billable_hours` are still private to each user, with no firm column.
- `Team.tsx` is still the old read-only admin page. `JoinFirm.tsx` and `useFirm.ts` exist but have no route.
- The case sync function changed in code but has not been deployed yet.
- No email domain is set up.

So this plan keeps the existing `firms` names rather than adding duplicate `organizations` tables, and adds only what is missing.

## Build order
1. **Fill the schema gaps (one migration that only adds things)**
   - `firm_invites`: add `role` (admin or member, default member), `max_uses` (null means unlimited) and `use_count`. Update `create_firm_invite` and `redeem_firm_invite` to use them.
   - Add a seat-cap trigger on `firm_members`. Before each insert it locks the firm row and rejects the 11th member. The lock in the accept-invite function stays too.
   - Add a nullable `firm_id` to `invoices` and `documents`, plus firm-aware policies like the ones on cases. Rewriting the current "own" policies there is unavoidable, because permissive policies combine with OR. Admin visibility stays exactly as it is today.
   - Add a guard trigger (reusing `guard_shared_record`): the owner cannot be changed, and an invoice or document tied to a case must match that case's firm.
   - Leaving a firm: records the person created stay with the firm, and the firm owner keeps edit rights.
2. **Deploy the case sync function** (already changed) and test it on a shared case.
3. **Team page rebuild**, open to law_firm, organization and admin roles:
   - No firm yet: a "Create workspace" form, plus "Join with code" for everyone.
   - In a firm: a roster with seats used out of 10. Owners and admins can create or replace the code (shown once, with a copy button), see active invites, revoke them, change member/admin roles (owner only) and remove members. Members can leave.
   - Add the `/join` route and send people back to it after sign-in when they open an invite link.
4. **Sharing controls**: a "Share with my firm" switch on the Cases, Clients, Invoices and Documents forms, and a "Firm" or "Private" badge in each list.
5. **Email invites**: hidden for now, because no sender domain exists. The function already supports them, so the button only needs turning on once a domain is set up.
6. **Tests** (database-level scripts run as different test users, cleaned up afterwards):
   - the 11th member is rejected
   - two accepts at the same moment with 9 members: exactly one succeeds
   - member A sees member B's shared case; an outsider does not; nobody sees B's private case
   - an expired code fails, a revoked code fails and a fully used code fails
   - a plain member cannot edit someone else's shared case, but a firm admin can
   - an admin still sees everything
   Then a browser check of the Team page flow.
7. Update AGENTS.md, remove roadmap.md (you asked for it to be deleted earlier) and commit.

## Risks
- Rewriting the invoice and document policies could break current access if done wrong. The tests in step 6 cover owners, members, outsiders and admins.
- Files in the case-documents storage are still private per user. Files a firm member uploaded cannot be opened by colleagues until the storage rules are extended. I suggest a follow-up step for this.
- Billable hours stay private for now.
- The student AI quota logic is not touched.

## What I need from you
1. Should invoices, which are financial data, be visible to all firm members, or only to owners and admins?
2. When a member leaves, should their shared records stay with the firm (my default) or go back to being private?
3. Should shared documents include the files themselves now, which adds the storage rule change, or later?
4. Do you own a domain for email invites? If not, the plan ships with codes only.
