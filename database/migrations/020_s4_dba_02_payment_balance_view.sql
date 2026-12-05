-- S4-DBA-02 (#160) — Payment Balance Views (Per Sale & Per Customer)

ALTER TABLE public.payment
    ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE NOT NULL;

-- 1. View: Sale total, total payments, and remaining balance per active sale
CREATE OR REPLACE VIEW public.v_sale_payment_balances AS
WITH active_payments AS (
    SELECT
        p.transno,
        COALESCE(SUM(p.amount), 0.00)::numeric(12,2) AS total_payments
    FROM public.payment p
    WHERE COALESCE(p.is_deleted, false) = false
    GROUP BY p.transno
)
SELECT
    st.transno,
    st.salesdate,
    st.custno,
    st.empno,
    st.total_amount AS sale_total,
    COALESCE(ap.total_payments, 0.00)::numeric(12,2) AS total_payments,
    ROUND((st.total_amount - COALESCE(ap.total_payments, 0.00))::numeric, 2)::numeric(12,2) AS balance
FROM public.v_sales_totals st
LEFT JOIN active_payments ap
    ON ap.transno = st.transno
WHERE COALESCE(st.is_deleted, false) = false;

-- 2. View: Total sales, total payments, and remaining balance per active customer
CREATE OR REPLACE VIEW public.v_customer_payment_balances AS
SELECT
    c.custno,
    c.custname,
    COALESCE(SUM(spb.sale_total), 0.00)::numeric(12,2) AS total_sales,
    COALESCE(SUM(spb.total_payments), 0.00)::numeric(12,2) AS total_payments,
    COALESCE(SUM(spb.balance), 0.00)::numeric(12,2) AS balance
FROM public.customer c
LEFT JOIN public.v_sale_payment_balances spb
    ON spb.custno = c.custno
WHERE COALESCE(c.is_deleted, false) = false
GROUP BY
    c.custno,
    c.custname;