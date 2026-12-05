-- S4-DBA-01 (#159) — Sales Line Amounts and Sales Totals

ALTER TABLE public.sales
    ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE public.salesdetail
    ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE NOT NULL;

-- 1. View: One row per active sale line with quantity, historical unit price, and line amount
CREATE OR REPLACE VIEW public.v_sales_line_amounts AS
SELECT
    s.transno,
    s.salesdate,
    s.custno,
    s.empno,
    sd.prodcode,
    sd.quantity,
    public.get_product_price_as_of(sd.prodcode, s.salesdate) AS unit_price,
    ROUND(
        (sd.quantity * COALESCE(public.get_product_price_as_of(sd.prodcode, s.salesdate), 0.00))::numeric,
        2
    ) AS line_amount
FROM public.sales s
JOIN public.salesdetail sd
    ON sd.transno = s.transno
WHERE COALESCE(s.is_deleted, false) = false
  AND COALESCE(sd.is_deleted, false) = false;

-- 2. View: Total amount per sale (returns 0.00 if the sale is deleted or has no active lines)
CREATE OR REPLACE VIEW public.v_sales_totals AS
SELECT
    s.transno,
    s.salesdate,
    s.custno,
    s.empno,
    COALESCE(s.is_deleted, false) AS is_deleted,
    CASE
        WHEN COALESCE(s.is_deleted, false) = true THEN 0.00::numeric(12,2)
        ELSE COALESCE(
            SUM(
                CASE
                    WHEN COALESCE(sd.is_deleted, false) = false
                    THEN ROUND(
                        (sd.quantity * COALESCE(public.get_product_price_as_of(sd.prodcode, s.salesdate), 0.00))::numeric,
                        2
                    )
                    ELSE 0.00::numeric
                END
            ),
            0.00
        )::numeric(12,2)
    END AS total_amount
FROM public.sales s
LEFT JOIN public.salesdetail sd
    ON sd.transno = s.transno
GROUP BY
    s.transno,
    s.salesdate,
    s.custno,
    s.empno,
    s.is_deleted;