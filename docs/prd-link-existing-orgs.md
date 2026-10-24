# PRD: Linking an existing organization to a parent (re-linking, adopting)

Status: APPROVED by the owner (2026-10-24): reuse the invitation (L1-L7); show past parents on the client's "Linked to" card (built in the same change); no cooling-off period. Next step: implementation.
Evidence base: read-only scan of `main` (b54b8971). Items marked **Unverified** were not read.

## 1. Problem

A client invitation can only create a NEW workspace. The accept route refuses anyone who already
has one: `apps/api/src/routes/client-invitations.ts:207-209` returns 409 `ALREADY_MEMBER` when a
`users` row exists for the signed-in account. Found in production on 2026-10-24: the account
`conveysproject+client1@gmail.com` had accepted an invite on 2026-10-20, was later unlinked, and kept
its workspace ("ZZ Test Client", `parent_organization_id` null). A fresh invite to the same email
cannot be accepted.

So today these cases have no product path:

1. A client leaves (or is removed), and the SAME parent wants it back.
2. A client leaves, and a DIFFERENT parent wants it.
3. An organization that signed up on its own, and a parent wants it as a client.

Either side may end a link at any time (D9 in `docs/prd-parent-child-orgs.md`: `unlinkChild`,
`apps/api/src/lib/parent-orgs.ts:94`). After unlinking, the organization keeps its data, users and
number; only the parent's access ends.

## 2. Goals and non-goals

Goals
- An existing, standalone organization can be linked to a parent, only with that organization's own
  admin's explicit yes, after a clear access warning.
- Re-linking to the same parent and linking to a new parent use the same flow.
- No new way for a parent to discover which emails or organizations exist on the platform.
- Every link is audited the same way as today.

Non-goals
- No automatic linking by email, phone, or WABA match.
- No super-admin silent linking (a logged exception stays possible, outside this feature).
- No moving a client from one parent to another in one step: the client leaves the first parent, then
  accepts the second.
- No change to billing: each organization keeps its own bill whoever its parent is.
- No history shared between parents: a new parent sees only the data that exists now; the previous
  parent's audit rows stay with it.

## 3. Decisions proposed (for the owner to confirm)

| # | Proposal |
|---|----------|
| L1 | Reuse the existing client invitation (same email, same link, same 7-day expiry). No new request table. |
| L2 | If the signed-in invitee is an ADMIN of an existing organization that has no parent and no children, the accept page offers "Link my existing workspace to X" instead of the dead-end error. |
| L3 | The invitee must see the access warning the invite already shows (full read access, can open it as an admin) and click an explicit confirm. For an existing workspace the warning says that ALL existing conversations, contacts and settings become readable and that the company can open the workspace as an admin. |
| L4 | One parent at a time: an organization that is already a child is refused (`CHILD_ALREADY_LINKED`). It must leave first. |
| L5 | A client that already has a workspace but is a plain member (not admin) cannot link; the message tells them to ask their admin. |
| L6 | Unknown email, wrong account, used, expired and revoked tokens look the same as today (no new information leaks). |
| L7 | The parent's Clients page shows the invitation as "accepted (linked existing workspace)" with the org name. |

## 4. How it works

Parent (no change to the UI): Clients, invite email. The server still does no user lookup when it
creates an invitation (`client-invitations.ts:65-66`), so a parent cannot learn whether an email
already has an account.

Invitee opens the emailed link. The existing preview route already tells the page whether an account
exists for that email (`accountExists`, `client-invitations.ts:163-168`; only the holder of the
emailed token sees it).

1. Account exists and signs in, has NO workspace: unchanged (creates a new workspace, links it).
2. Account exists, signs in, is admin of an unlinked organization: the page shows the link prompt.
   On confirm: `POST /v1/client-invitations/:token/link-existing`.
3. Account exists, belongs to a workspace but is not an admin, or the organization is already a child
   or has children: a clear message, no link.

## 5. API

`POST /v1/client-invitations/:token/link-existing` (public route like accept; requires a valid Bearer
session; no body)

1. Rate limit like accept (per IP credential limiter). **Unverified:** exact limiter name; reuse the one
   the accept route uses.
2. `verifyBearer` -> userId, else 401 `UNAUTHORIZED` (same as accept). The token type must be `user`
   (an admin-console token gets the same 401).
3. Load the invitation; if missing, not `pending` or expired -> 400 `INVALID_TOKEN` (same as accept).
4. Account email must equal the invitation email, else 403 `EMAIL_MISMATCH` (same as accept).
5. Load `users` for the account: none -> 409 `NO_WORKSPACE` (use the normal accept); role not `admin`,
   or `isActive` false, or `deletedAt` set -> 403 `NOT_ADMIN` (a removed admin cannot consent). An
   organization with `isParent` true -> 409 `CHILD_UNAVAILABLE` (checked before `linkChild`).
6. Check the parent can still be a parent (`canBeParent`), as accept does.
7. In one transaction: `linkChild(tx, invitation.parentOrganizationId, user.organizationId, userId)`
   then claim the invitation (`pending` -> `accepted`, `acceptedOrgId` = the org) with the same
   compare-and-set as accept (`client-invitations.ts:229-234`). Errors map as accept maps them
   (`CHILD_ALREADY_LINKED`, `CHILD_HAS_CHILDREN`, `PARENT_NOT_ENABLED` ->
   409 `PARENT_UNAVAILABLE` or 409 `CHILD_UNAVAILABLE`).
8. Audit: `linkChild` writes `linked`. Add `metadata: { via: "invitation_existing_org" }`.
   **Unverified:** whether `linkChild` accepts metadata today; if not, write a second
   `parent_audit_events` row `link_existing_confirmed` in the same transaction.

The preview route (`GET /v1/client-invitations/:token`) returns one extra boolean only to the holder of
the token: `accountHasWorkspace` is NOT added (it would leak tenancy); the accept page learns it
from the 409 on the existing accept call, or from the signed-in user's own profile (**Unverified**
which is simpler). Decision at plan time; the security rule is that no new field reveals anything to a
caller who lacks the token.

## 6. Data model

No schema change. No migration. `client_invitations.accepted_org_id` already stores the linked org.

## 7. Security and tenancy

- Consent: only a signed-in admin of the SAME organization that is being linked, whose email equals the
  invited email, can link it. A parent cannot link any organization by itself.
- The org to link comes from the caller's own `users` row, never from the request.
- Tenant isolation: the transaction locks both organization rows (`linkChild` already does) and is
  compare-and-set, so two concurrent accepts, or an accept racing a leave, serialize.
- No enumeration: invitation creation still performs no lookups; unknown, used, revoked and expired
  tokens return the same 400/404 as today.
- Impersonation: an impersonation session must not be able to confirm a link (the impersonation guard
  blocks writes by default; **Unverified** that this route is covered; add a test).
- The access warning shown at accept time is shown again before the confirm (L3).
- Super admin gating stays: the parent must be `isParent` (`canBeParent`).
- Rollback: unlink the child (existing route), no data migration.

## 8. Rollout

- No flag needed (no new data, and the path only runs for an invited email that already has an admin
  account).
- Release note for parents: "A client who already has a WBMSG workspace can now accept your invitation."
- Release note for clients (on the accept page): the access warning, plainly.

## 9. Acceptance criteria and tests

- [x] 1. Admin of an unlinked org with a matching invitation: link succeeds, parent sees the child, invitation
   `accepted`, audit row exists.
- [x] 2. Same flow when the org had been linked to this parent earlier (re-link): succeeds.
- [x] 3. Org currently linked to another parent: 409 (code `CHILD_UNAVAILABLE` as built, from `CHILD_ALREADY_LINKED`), nothing changes.
- [x] 4. Org that has children: refused.
- [x] 5. Non-admin member: 403 `NOT_ADMIN`. No workspace: 409 `NO_WORKSPACE`.
- [x] 6. Wrong account, expired, revoked, used token: same responses as accept today.
- [x] 7. Parent whose capability is switched off after the invite: 409, not linked.
- [x] 8. Two concurrent confirms, or confirm racing the child leaving: exactly one wins.
- [x] 9. An impersonation session cannot confirm.
- [x] 10. No response or error text differs between "email has an account" and "email has none" for the parent.
- [x] 11. Web: the prompt appears only for a signed-in admin of an unlinked org; the warning is visible; the
    default (new-account) accept page is unchanged.

## 10. Risks and open questions

- A parent can invite an email it learned elsewhere. That email's admin still decides (L3); the cost to
  the invitee is an unwanted email, the same as any invitation today.
- If the invited admin is the owner of several organizations: v1 supports one org per user
  (`users.organizationId`); **Unverified** whether multi-org membership exists. If it does, ask which one.
- Decided by the owner (2026-10-24): the client's "Linked to" card lists its past parents (from
  `parent_audit_events`, `linked` and `unlinked_*` rows for that child, parent organization name and dates;
  child admin only, own organization only); a former parent gets no "previously linked" hint when it invites
  the same email; no cooling-off period after leaving.
