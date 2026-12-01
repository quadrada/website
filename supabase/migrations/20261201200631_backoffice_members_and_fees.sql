-- Backoffice: staff roles, members, membership fees and an audit log (docs/decisions/0008).
-- Access rules live here as row-level security, so no screen or API call can bypass them.

CREATE SCHEMA private;
-- Policies call the role helpers below, so signed-in users need to reach them; the schema is not exposed by the Data API.
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE TYPE public.staff_role AS ENUM ('admin', 'tesoureiro', 'secretario', 'conselho_fiscal');
CREATE TYPE public.member_status AS ENUM ('ativo', 'suspenso', 'saiu');

-- Staff roles ---------------------------------------------------------------

CREATE TABLE public.staff_roles (
    user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    role public.staff_role NOT NULL,
    granted_at timestamptz NOT NULL DEFAULT now(),
    granted_by uuid DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE SET NULL,
    PRIMARY KEY (user_id, role)
);
CREATE INDEX staff_roles_granted_by_idx ON public.staff_roles (granted_by);

-- SECURITY DEFINER so policies on staff_roles itself can call it without recursing into its own RLS.
CREATE FUNCTION private.has_staff_role(allowed public.staff_role[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.staff_roles AS sr
        WHERE sr.user_id = (SELECT auth.uid())
            AND sr.role = ANY (allowed)
    );
$$;

CREATE FUNCTION private.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
    SELECT private.has_staff_role(enum_range(NULL::public.staff_role));
$$;

-- Conselho fiscal is read-only by design (statutory oversight role).
CREATE FUNCTION private.can_edit_records()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
    SELECT private.has_staff_role(ARRAY['admin', 'tesoureiro', 'secretario']::public.staff_role[]);
$$;

CREATE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
    SELECT private.has_staff_role(ARRAY['admin']::public.staff_role[]);
$$;

REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC, anon;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA private TO authenticated;

-- Members -------------------------------------------------------------------

CREATE TABLE public.members (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name text NOT NULL CHECK (btrim(full_name) <> ''),
    nickname text,
    email text,
    phone text,
    joined_on date,
    status public.member_status NOT NULL DEFAULT 'ativo',
    left_on date,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT members_left_on_only_when_left CHECK (left_on IS NULL OR status = 'saiu')
);
COMMENT ON COLUMN public.members.nickname IS 'Name used day to day and in the old spreadsheets, e.g. "Alemão".';
-- Email becomes the member's login once the members area opens, so it must identify one person.
CREATE UNIQUE INDEX members_email_key ON public.members (lower(email)) WHERE email IS NOT NULL;
CREATE INDEX members_full_name_idx ON public.members (full_name);

-- Membership fees -----------------------------------------------------------

-- The monthly fee in force from a given month; one rate for every member.
CREATE TABLE public.fee_rates (
    valid_from date PRIMARY KEY CHECK (extract(DAY FROM valid_from) = 1),
    monthly_amount numeric(8, 2) NOT NULL CHECK (monthly_amount > 0)
);
INSERT INTO public.fee_rates (valid_from, monthly_amount) VALUES ('2000-01-01', 5.00);

CREATE TABLE public.payment_methods (
    code text PRIMARY KEY,
    label text NOT NULL,
    -- Shown in the compact year grid, where the full label does not fit.
    short_label text NOT NULL,
    sort_order smallint NOT NULL DEFAULT 0
);
INSERT INTO public.payment_methods (code, label, short_label, sort_order) VALUES
    ('transferencia', 'Transferência / Multibanco', 'Transf.', 1),
    ('numerario', 'Numerário', 'Num.', 2),
    ('mbway', 'MB WAY', 'MB WAY', 3),
    ('evento', 'Compensação (evento)', 'Evento', 4),
    ('outro', 'Outro', 'Outro', 5);

-- One payment as received (one transfer, one cash handover); it covers one or more months.
CREATE TABLE public.fee_payments (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id bigint NOT NULL REFERENCES public.members (id) ON DELETE RESTRICT,
    paid_on date NOT NULL,
    method text NOT NULL REFERENCES public.payment_methods (code),
    notes text,
    recorded_by uuid DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (id, member_id)
);
CREATE INDEX fee_payments_member_id_idx ON public.fee_payments (member_id);
CREATE INDEX fee_payments_paid_on_idx ON public.fee_payments (paid_on);
CREATE INDEX fee_payments_method_idx ON public.fee_payments (method);
CREATE INDEX fee_payments_recorded_by_idx ON public.fee_payments (recorded_by);

-- The months a payment covers. The composite key makes paying the same month twice impossible.
CREATE TABLE public.fee_payment_months (
    member_id bigint NOT NULL,
    month date NOT NULL CHECK (extract(DAY FROM month) = 1),
    payment_id bigint NOT NULL,
    amount numeric(8, 2) NOT NULL CHECK (amount >= 0),
    PRIMARY KEY (member_id, month),
    FOREIGN KEY (payment_id, member_id) REFERENCES public.fee_payments (id, member_id) ON DELETE CASCADE
);
CREATE INDEX fee_payment_months_payment_idx ON public.fee_payment_months (payment_id, member_id);

-- Records a payment and the consecutive months it covers, atomically; RLS still applies (invoker).
CREATE FUNCTION public.record_fee_payment(
    p_member_id bigint,
    p_first_month date,
    p_month_count integer,
    p_paid_on date,
    p_method text,
    p_notes text DEFAULT NULL
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_first_month date := date_trunc('month', p_first_month)::date;
    v_payment_id bigint;
BEGIN
    IF p_month_count IS NULL OR p_month_count NOT BETWEEN 1 AND 36 THEN
        RAISE EXCEPTION 'month count must be between 1 and 36, got %', p_month_count
            USING ERRCODE = 'invalid_parameter_value';
    END IF;

    INSERT INTO public.fee_payments (member_id, paid_on, method, notes)
    VALUES (p_member_id, p_paid_on, p_method, nullif(btrim(p_notes), ''))
    RETURNING id INTO v_payment_id;

    INSERT INTO public.fee_payment_months (member_id, month, payment_id, amount)
    SELECT
        p_member_id,
        covered.month,
        v_payment_id,
        (
            SELECT fr.monthly_amount
            FROM public.fee_rates AS fr
            WHERE fr.valid_from <= covered.month
            ORDER BY fr.valid_from DESC
            LIMIT 1
        )
    FROM (
        SELECT (v_first_month + make_interval(months => offset_months))::date AS month
        FROM generate_series(0, p_month_count - 1) AS offset_months
    ) AS covered;

    RETURN v_payment_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.record_fee_payment FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_fee_payment TO authenticated;

-- "Paid through" is the end of the first unbroken run of paid months: an earlier unpaid month
-- is still owed even if later months were paid. Never typed by hand (docs/decisions/0005).
CREATE VIEW public.member_fee_status
WITH (security_invoker = true)
AS
WITH numbered AS (
    SELECT
        fpm.member_id,
        fpm.month,
        (extract(YEAR FROM fpm.month) * 12 + extract(MONTH FROM fpm.month))::integer
            - row_number() OVER (PARTITION BY fpm.member_id ORDER BY fpm.month) AS run_key
    FROM public.fee_payment_months AS fpm
),
runs AS (
    SELECT
        member_id,
        run_key,
        max(month) AS run_end
    FROM numbered
    GROUP BY member_id, run_key
),
summary AS (
    SELECT
        member_id,
        (array_agg(run_end ORDER BY run_key))[1] AS paid_through,
        max(run_end) AS last_paid_month
    FROM runs
    GROUP BY member_id
),
lisbon_today AS (
    SELECT date_trunc('month', (now() AT TIME ZONE 'Europe/Lisbon'))::date AS current_month
)
SELECT
    m.id AS member_id,
    s.paid_through,
    s.last_paid_month,
    -- Months before the current one that are not covered; the current month is not yet late.
    CASE
        WHEN s.paid_through IS NULL THEN NULL
        ELSE greatest(
            0,
            (extract(YEAR FROM t.current_month) * 12 + extract(MONTH FROM t.current_month))::integer
                - (extract(YEAR FROM s.paid_through) * 12 + extract(MONTH FROM s.paid_through))::integer
                - 1
        )
    END AS months_behind
FROM public.members AS m
CROSS JOIN lisbon_today AS t
LEFT JOIN summary AS s ON s.member_id = m.id;

-- Audit log -----------------------------------------------------------------

-- Append-only: written by triggers, readable by staff, never editable through the API.
CREATE TABLE public.audit_log (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    occurred_at timestamptz NOT NULL DEFAULT now(),
    -- No foreign key: the entry must survive the deletion of the account that made it.
    actor_id uuid,
    table_name text NOT NULL,
    record_id text,
    action text NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    old_data jsonb,
    new_data jsonb
);
CREATE INDEX audit_log_occurred_at_idx ON public.audit_log (occurred_at DESC);
CREATE INDEX audit_log_record_idx ON public.audit_log (table_name, record_id);

-- TG_ARGV[0] names the column that identifies the row (e.g. member_id for fee months).
CREATE FUNCTION private.write_audit_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_old jsonb := CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END;
    v_new jsonb := CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END;
BEGIN
    IF TG_OP = 'UPDATE' AND v_old = v_new THEN
        RETURN NULL;
    END IF;

    INSERT INTO public.audit_log (actor_id, table_name, record_id, action, old_data, new_data)
    VALUES (
        (SELECT auth.uid()),
        TG_TABLE_NAME,
        coalesce(v_new, v_old) ->> TG_ARGV[0],
        TG_OP,
        v_old,
        v_new
    );
    RETURN NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION private.write_audit_log FROM PUBLIC, anon, authenticated;

CREATE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER members_set_updated_at
    BEFORE UPDATE ON public.members
    FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER members_audit
    AFTER INSERT OR UPDATE OR DELETE ON public.members
    FOR EACH ROW EXECUTE FUNCTION private.write_audit_log('id');
CREATE TRIGGER fee_payments_audit
    AFTER INSERT OR UPDATE OR DELETE ON public.fee_payments
    FOR EACH ROW EXECUTE FUNCTION private.write_audit_log('member_id');
CREATE TRIGGER fee_payment_months_audit
    AFTER INSERT OR UPDATE OR DELETE ON public.fee_payment_months
    FOR EACH ROW EXECUTE FUNCTION private.write_audit_log('member_id');
CREATE TRIGGER staff_roles_audit
    AFTER INSERT OR UPDATE OR DELETE ON public.staff_roles
    FOR EACH ROW EXECUTE FUNCTION private.write_audit_log('user_id');
CREATE TRIGGER fee_rates_audit
    AFTER INSERT OR UPDATE OR DELETE ON public.fee_rates
    FOR EACH ROW EXECUTE FUNCTION private.write_audit_log('valid_from');
CREATE TRIGGER payment_methods_audit
    AFTER INSERT OR UPDATE OR DELETE ON public.payment_methods
    FOR EACH ROW EXECUTE FUNCTION private.write_audit_log('code');

-- Privileges: nothing for anonymous visitors; signed-in users get only what policies can narrow --

REVOKE ALL ON
    public.staff_roles,
    public.members,
    public.fee_rates,
    public.payment_methods,
    public.fee_payments,
    public.fee_payment_months,
    public.audit_log,
    public.member_fee_status
FROM anon, authenticated;

GRANT SELECT, INSERT, DELETE ON public.staff_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.members TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.fee_payments, public.fee_payment_months TO authenticated;
GRANT SELECT ON public.fee_rates, public.payment_methods, public.audit_log, public.member_fee_status TO authenticated;

-- Row-level security ----------------------------------------------------------

ALTER TABLE public.staff_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_payment_months ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see their own roles; admins see all"
    ON public.staff_roles FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()) OR (SELECT private.is_admin()));
CREATE POLICY "Admins grant roles"
    ON public.staff_roles FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.is_admin()));
-- An admin cannot drop their own admin role, so the association can't lock itself out.
CREATE POLICY "Admins revoke roles, except their own admin role"
    ON public.staff_roles FOR DELETE TO authenticated
    USING (
        (SELECT private.is_admin())
        AND NOT (user_id = (SELECT auth.uid()) AND role = 'admin')
    );

CREATE POLICY "Staff read members"
    ON public.members FOR SELECT TO authenticated
    USING ((SELECT private.is_staff()));
CREATE POLICY "Editors add members"
    ON public.members FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.can_edit_records()));
CREATE POLICY "Editors update members"
    ON public.members FOR UPDATE TO authenticated
    USING ((SELECT private.can_edit_records()))
    WITH CHECK ((SELECT private.can_edit_records()));
CREATE POLICY "Admins delete members"
    ON public.members FOR DELETE TO authenticated
    USING ((SELECT private.is_admin()));

CREATE POLICY "Staff read fee rates"
    ON public.fee_rates FOR SELECT TO authenticated
    USING ((SELECT private.is_staff()));
CREATE POLICY "Staff read payment methods"
    ON public.payment_methods FOR SELECT TO authenticated
    USING ((SELECT private.is_staff()));

CREATE POLICY "Staff read payments"
    ON public.fee_payments FOR SELECT TO authenticated
    USING ((SELECT private.is_staff()));
CREATE POLICY "Editors record payments"
    ON public.fee_payments FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.can_edit_records()) AND recorded_by = (SELECT auth.uid()));
CREATE POLICY "Editors delete payments"
    ON public.fee_payments FOR DELETE TO authenticated
    USING ((SELECT private.can_edit_records()));

CREATE POLICY "Staff read paid months"
    ON public.fee_payment_months FOR SELECT TO authenticated
    USING ((SELECT private.is_staff()));
CREATE POLICY "Editors record paid months"
    ON public.fee_payment_months FOR INSERT TO authenticated
    WITH CHECK ((SELECT private.can_edit_records()));
CREATE POLICY "Editors delete paid months"
    ON public.fee_payment_months FOR DELETE TO authenticated
    USING ((SELECT private.can_edit_records()));

CREATE POLICY "Staff read the audit log"
    ON public.audit_log FOR SELECT TO authenticated
    USING ((SELECT private.is_staff()));
