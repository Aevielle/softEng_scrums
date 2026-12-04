-- S4-DBA-05 (#163) — Verify Delete & Restore Rules for Sales
-- Non-destructive verification script (wrapped in BEGIN / ROLLBACK)

-- 1. Hard DELETE is blocked by trg_block_hard_delete()
BEGIN;
DELETE FROM public.sales WHERE transno = 'T-001';
ROLLBACK;

-- 2. Soft DELETE on a sale with active lines/payments is blocked by trg_check_children()
BEGIN;
UPDATE public.sales SET is_deleted = true WHERE transno = 'TR000001';
ROLLBACK;

-- 3. Soft DELETE & RESTORE on a sale without active children succeeds
BEGIN;
INSERT INTO public.sales (transno, custno, empno, salesdate, is_deleted)
VALUES ('TDEL0001', 'C0001', '00027', CURRENT_DATE, false);

UPDATE public.sales SET is_deleted = true WHERE transno = 'TDEL0001';
SELECT transno, is_deleted FROM public.sales WHERE transno = 'TDEL0001';

UPDATE public.sales SET is_deleted = false WHERE transno = 'TDEL0001';
SELECT transno, is_deleted FROM public.sales WHERE transno = 'TDEL0001';
ROLLBACK;