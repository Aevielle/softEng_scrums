-- S3-DBA-05 (#133): Add idempotent synthetic HR demo data

ALTER TABLE public.department
    ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE public.job
    ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE public.employee
    ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE NOT NULL;

ALTER TABLE public.jobhistory
    ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE NOT NULL;

-- 1. Demo Departments (1 soft-deleted row: D04)
INSERT INTO public.department (deptcode, deptname, is_deleted)
VALUES
    ('D01', 'Demo Engineering', false),
    ('D02', 'Demo Human Res.', false),
    ('D03', 'Demo Operations', false),
    ('D04', 'Demo Archive Dept', true)
ON CONFLICT (deptcode) DO NOTHING;

-- 2. Demo Jobs (1 soft-deleted row: J004)
INSERT INTO public.job (jobcode, jobdesc, is_deleted)
VALUES
    ('J001', 'Demo Analyst', false),
    ('J002', 'Demo Senior Staff', false),
    ('J003', 'Demo Coordinator', false),
    ('J004', 'Demo Legacy Role', true)
ON CONFLICT (jobcode) DO NOTHING;

-- 3. Demo Employees (synthetic names only; 1 sepdate: E-003; 1 deleted: E-004)
INSERT INTO public.employee (empno, lastname, firstname, gender, birthdate, hiredate, sepdate, is_deleted)
VALUES
    ('E-001', 'Reyes',   'Marco', 'M', '1996-04-12', '2021-02-01', NULL,         false),
    ('E-002', 'Santos',  'Elena', 'F', '1995-08-23', '2020-07-15', NULL,         false),
    ('E-003', 'Lim',     'Devon', 'M', '1992-11-05', '2019-03-10', '2024-06-30', false),
    ('E-004', 'Mendoza', 'Tessa', 'F', '1998-01-19', '2022-05-02', NULL,         true)
ON CONFLICT (empno) DO NOTHING;

-- 4. Demo Job History (>1 row for E-001 and E-002; 1 deleted row)
INSERT INTO public.jobhistory (empno, jobcode, effdate, salary, deptcode, is_deleted)
VALUES
    ('E-001', 'J001', '2021-02-01', 35000.00, 'D01', false),
    ('E-001', 'J002', '2023-02-01', 48000.00, 'D01', false),
    ('E-002', 'J003', '2020-07-15', 32000.00, 'D02', false),
    ('E-002', 'J002', '2022-08-01', 45000.00, 'D02', false),
    ('E-003', 'J003', '2019-03-10', 34000.00, 'D03', false),
    ('E-004', 'J001', '2022-05-02', 30000.00, 'D01', true)
ON CONFLICT (empno, jobcode, effdate) DO NOTHING;