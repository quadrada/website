# 0008 — Backoffice first: staff roles, fee payments and audit log

- Status: Accepted (supersedes 0005)
- Date: 2026-12-01

## Context

Before members can log in, the people who keep the records (secretaries, treasurer) need a
stable place to maintain members and membership fees, replacing the Excel files
("Sócios 2026", "QUOTAS 2026"). The bar tabs ("CONSUMOS") and monthly accounts
("BALANCETES MENSAIS") follow later. The association has no official member numbers and does
not want them. Fee rules are the same for every member (€5/month today) but not fully defined.

## Decision

- **Backoffice comes before the members area.** It lives at `/backoffice`; members' login is
  a later step.
- **Login by 6-digit email code** (Supabase Auth OTP), typed on `/entrar`. No passwords and
  no public sign-up: accounts are created by an admin (Acessos page or `npm run staff:add`).
  A code is used instead of a magic link because links break when the email is opened on
  another device or in an in-app browser.
- **Four staff roles**, a person can hold several:
  - `admin` — everything, plus granting and removing access. An admin cannot remove their
    own admin role, so the association cannot lock itself out.
  - `tesoureiro`, `secretario` — manage members and fees.
  - `conselho_fiscal` — read-only (statutory oversight).
- **Enforced in the database** with row-level security; the UI only hides what a role cannot
  do. pgTAP tests (`supabase/tests/database/`) prove each rule and run in CI.
- **Members** have no number; they are identified internally by an id and shown by name and
  nickname ("alcunha"), which is how the spreadsheets refer to them.
- **Fees**: a payment (`fee_payments`: date, method, notes, who recorded it) covers one or
  more months (`fee_payment_months`). A month can only be paid once. Deleting a payment
  frees its months. "Paid through" is the end of the first unbroken run of paid months and
  is always computed (`member_fee_status` view), never typed. The monthly amount
  (`fee_rates`) and payment methods are data, so they can change without code changes.
- **Audit log**: database triggers record every insert, update and delete on members,
  payments, rates, methods and roles, with who and when. It is readable by all staff and
  cannot be edited or deleted through the app.

## Alternatives considered

- **Store "paid until" per member, like the spreadsheet** — simpler, but loses history and
  hides mistakes; computing it from payments keeps both.
- **One row per payment only, with a month range** — harder to prevent overlapping months;
  one row per month makes "paid twice" impossible via a primary key.
- **Generic admin tool (Supabase Studio, Retool)** — no work to build, but too technical for
  the secretaries and harder to restrict per role.

## Consequences

- Importing the real spreadsheets needs a nickname → member mapping checked by a secretary,
  since the files use different names for the same person.
- Fee rules still to confirm with the board (codes MB/PG/GALA/CARNAVAL, the "Saldo" column,
  partial payments). The model handles a rate change over time; exemptions or reduced fees
  would need a small schema change.
- When the members area opens, `members.email` becomes the login link between a person and
  their record, so it is unique.
- The secret Supabase key is used server-side only, to create staff logins and to show who
  made each change (login emails are not reachable through RLS).
