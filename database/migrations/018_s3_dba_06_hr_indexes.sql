-- S3-DBA-06 (#134) — Idempotent HR Indexes

CREATE INDEX IF NOT EXISTS idx_employee_active_empno
    ON public.employee USING btree (empno)
    WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_employee_active_name
    ON public.employee USING btree (lastname, firstname)
    WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_employee_hiredate
    ON public.employee USING btree (hiredate);

CREATE INDEX IF NOT EXISTS idx_employee_sepdate
    ON public.employee USING btree (sepdate)
    WHERE sepdate IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_department_active_deptname
    ON public.department USING btree (deptname)
    WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_job_active_jobdesc
    ON public.job USING btree (jobdesc)
    WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_jobhistory_active_deptcode_effdate
    ON public.jobhistory USING btree (deptcode, effdate DESC)
    WHERE is_deleted = false AND deptcode IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_jobhistory_active_jobcode_effdate
    ON public.jobhistory USING btree (jobcode, effdate DESC)
    WHERE is_deleted = false;