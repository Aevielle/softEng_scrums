-- S4-DBA-04 (#162) — Audit Log Query with User, Date, and Action Filters

CREATE OR REPLACE VIEW public.v_audit_logs AS
SELECT
    al.audit_id,
    al.user_id,
    al.action_by,
    al.action,
    al.table_name,
    COALESCE(
        NULLIF(al.record_key, 'null'),
        al.new_values ->> 'id',
        al.new_values ->> 'transno',
        al.new_values ->> 'empno',
        al.new_values ->> 'custno',
        al.new_values ->> 'prodcode',
        al.old_values ->> 'id',
        al.old_values ->> 'transno',
        al.old_values ->> 'empno'
    ) AS record_identifier,
    al.record_key AS raw_record_key,
    al.old_values,
    al.new_values,
    al.action_at
FROM public.audit_log al;

CREATE OR REPLACE FUNCTION public.get_audit_logs(
    p_user text DEFAULT NULL,
    p_from_date date DEFAULT NULL,
    p_to_date date DEFAULT NULL,
    p_action text DEFAULT NULL
)
RETURNS TABLE (
    audit_id bigint,
    user_id integer,
    action_by varchar,
    action varchar,
    table_name varchar,
    record_identifier text,
    raw_record_key varchar,
    old_values jsonb,
    new_values jsonb,
    action_at timestamptz
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        val.audit_id,
        val.user_id,
        val.action_by,
        val.action,
        val.table_name,
        val.record_identifier,
        val.raw_record_key,
        val.old_values,
        val.new_values,
        val.action_at
    FROM public.v_audit_logs val
    WHERE (
            p_user IS NULL
            OR btrim(p_user) = ''
            OR val.user_id::text = btrim(p_user)
            OR val.action_by ILIKE '%' || btrim(p_user) || '%'
          )
      AND (
            p_from_date IS NULL
            OR val.action_at >= p_from_date::timestamptz
          )
      AND (
            p_to_date IS NULL
            OR val.action_at < (p_to_date + INTERVAL '1 day')::timestamptz
          )
      AND (
            p_action IS NULL
            OR btrim(p_action) = ''
            OR UPPER(val.action) = UPPER(btrim(p_action))
          )
    ORDER BY val.action_at DESC, val.audit_id DESC;
$$;