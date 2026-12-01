-- Hosted projects no longer grant new tables to service_role by default. Server-side scripts
-- (scripts/add-staff.mjs, the Excel import) use it; it bypasses RLS, so only privileges are needed.

GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.staff_roles,
    public.members,
    public.fee_rates,
    public.payment_methods,
    public.fee_payments,
    public.fee_payment_months
TO service_role;

-- The audit log stays append-only for every API role, including this one.
REVOKE ALL ON public.audit_log FROM service_role;
GRANT SELECT ON public.audit_log, public.member_fee_status TO service_role;

GRANT EXECUTE ON FUNCTION public.record_fee_payment TO service_role;
