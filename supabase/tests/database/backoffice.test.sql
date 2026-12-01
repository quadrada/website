BEGIN;
SELECT plan(24);

INSERT INTO auth.users (id, email) VALUES
    ('00000000-0000-0000-0000-00000000000a', 'admin@test.local'),
    ('00000000-0000-0000-0000-00000000000b', 'secretario@test.local'),
    ('00000000-0000-0000-0000-00000000000c', 'fiscal@test.local'),
    ('00000000-0000-0000-0000-00000000000d', 'sem-acesso@test.local');
INSERT INTO public.staff_roles (user_id, role) VALUES
    ('00000000-0000-0000-0000-00000000000a', 'admin'),
    ('00000000-0000-0000-0000-00000000000b', 'secretario'),
    ('00000000-0000-0000-0000-00000000000c', 'conselho_fiscal');

CREATE FUNCTION pg_temp.act_as(user_id uuid) RETURNS void LANGUAGE sql AS $$
    SELECT set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
$$;

-- Anonymous visitors --------------------------------------------------------

SET LOCAL ROLE anon;
SELECT throws_ok('SELECT count(*) FROM public.members', '42501', NULL, 'anonymous visitors cannot read members');
RESET ROLE;

-- Secretário records members and payments ------------------------------------

SELECT pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
SELECT lives_ok(
    $$INSERT INTO public.members (full_name, nickname) VALUES ('Sócio de Teste', 'Teste'), ('Sócio Atrasado', NULL)$$,
    'secretário adds members'
);
SELECT lives_ok(
    $$SELECT public.record_fee_payment(
        (SELECT id FROM public.members WHERE full_name = 'Sócio de Teste'), '2026-01-01', 3, '2026-01-05', 'numerario')$$,
    'secretário records a payment covering three months'
);
SELECT is(
    (SELECT sum(amount) FROM public.fee_payment_months
     WHERE member_id = (SELECT id FROM public.members WHERE full_name = 'Sócio de Teste')),
    15.00::numeric,
    'each covered month is charged the current monthly fee'
);
SELECT throws_ok(
    $$SELECT public.record_fee_payment(
        (SELECT id FROM public.members WHERE full_name = 'Sócio de Teste'), '2026-03-01', 1, '2026-03-02', 'numerario')$$,
    '23505', NULL, 'a month cannot be paid twice'
);
SELECT throws_ok(
    $$SELECT public.record_fee_payment(
        (SELECT id FROM public.members WHERE full_name = 'Sócio de Teste'), '2026-06-01', 0, '2026-06-01', 'numerario')$$,
    '22023', NULL, 'a payment must cover at least one month'
);
SELECT throws_ok(
    $$INSERT INTO public.fee_payments (member_id, paid_on, method, recorded_by)
      VALUES ((SELECT id FROM public.members LIMIT 1), '2026-01-01', 'numerario', '00000000-0000-0000-0000-00000000000a')$$,
    '42501', NULL, 'a payment cannot be recorded in another user''s name'
);
SELECT lives_ok(
    $$SELECT public.record_fee_payment(
        (SELECT id FROM public.members WHERE full_name = 'Sócio de Teste'), '2026-05-01', 1, '2026-05-02', 'mbway')$$,
    'secretário records a later month, leaving April unpaid'
);
SELECT lives_ok(
    $$SELECT public.record_fee_payment(
        (SELECT id FROM public.members WHERE full_name = 'Sócio Atrasado'),
        (date_trunc('month', now() AT TIME ZONE 'Europe/Lisbon') - interval '3 months')::date, 2, '2026-01-01', 'numerario')$$,
    'secretário records two months ending two months ago'
);

-- Paid-through status ---------------------------------------------------------

SELECT is(
    (SELECT paid_through FROM public.member_fee_status
     WHERE member_id = (SELECT id FROM public.members WHERE full_name = 'Sócio de Teste')),
    '2026-03-01'::date,
    'paid-through stops at the first unpaid month, even if later months are paid'
);
SELECT is(
    (SELECT last_paid_month FROM public.member_fee_status
     WHERE member_id = (SELECT id FROM public.members WHERE full_name = 'Sócio de Teste')),
    '2026-05-01'::date,
    'the latest paid month is still reported'
);
SELECT is(
    (SELECT months_behind FROM public.member_fee_status
     WHERE member_id = (SELECT id FROM public.members WHERE full_name = 'Sócio Atrasado')),
    1,
    'only months before the current one count as behind'
);

-- Secretário limits -----------------------------------------------------------

DELETE FROM public.members WHERE full_name = 'Sócio Atrasado';
SELECT is(
    (SELECT count(*)::integer FROM public.members WHERE full_name = 'Sócio Atrasado'),
    1,
    'secretário cannot delete members (only admins can)'
);
SELECT throws_ok(
    $$INSERT INTO public.staff_roles (user_id, role) VALUES ('00000000-0000-0000-0000-00000000000d', 'admin')$$,
    '42501', NULL, 'secretário cannot grant roles'
);

-- Audit log -----------------------------------------------------------------

SELECT is(
    (SELECT count(*)::integer FROM public.audit_log
     WHERE table_name = 'members' AND action = 'INSERT' AND actor_id = '00000000-0000-0000-0000-00000000000b'),
    2,
    'every member insert is logged with who made it'
);
SELECT throws_ok(
    $$INSERT INTO public.audit_log (table_name, action) VALUES ('members', 'DELETE')$$,
    '42501', NULL, 'the audit log cannot be written directly'
);
SELECT throws_ok(
    $$DELETE FROM public.audit_log$$,
    '42501', NULL, 'the audit log cannot be erased'
);
RESET ROLE;

-- Conselho fiscal is read-only -------------------------------------------------

SELECT pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
SELECT is(
    (SELECT count(*)::integer FROM public.members WHERE full_name IN ('Sócio de Teste', 'Sócio Atrasado')),
    2,
    'conselho fiscal reads members'
);
SELECT throws_ok(
    $$INSERT INTO public.members (full_name) VALUES ('Intruso')$$,
    '42501', NULL, 'conselho fiscal cannot add members'
);
DELETE FROM public.fee_payments;
SELECT is(
    (SELECT count(*)::integer FROM public.fee_payments AS fp
     JOIN public.members AS m ON m.id = fp.member_id
     WHERE m.full_name IN ('Sócio de Teste', 'Sócio Atrasado')),
    3,
    'conselho fiscal cannot delete payments'
);
RESET ROLE;

-- Users without a role see nothing -------------------------------------------

SELECT pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
SELECT is((SELECT count(*)::integer FROM public.members), 0, 'a user without a staff role sees no members');
RESET ROLE;

-- Admin --------------------------------------------------------------------

SELECT pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
SELECT lives_ok(
    $$INSERT INTO public.staff_roles (user_id, role) VALUES ('00000000-0000-0000-0000-00000000000d', 'tesoureiro')$$,
    'admin grants roles'
);
DELETE FROM public.staff_roles WHERE user_id = '00000000-0000-0000-0000-00000000000a' AND role = 'admin';
SELECT is(
    (SELECT count(*)::integer FROM public.staff_roles
     WHERE user_id = '00000000-0000-0000-0000-00000000000a' AND role = 'admin'),
    1,
    'admin cannot remove their own admin role'
);
SELECT lives_ok(
    $$DELETE FROM public.fee_payments WHERE member_id = (SELECT id FROM public.members WHERE full_name = 'Sócio Atrasado')$$,
    'admin deletes a payment'
);
RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
