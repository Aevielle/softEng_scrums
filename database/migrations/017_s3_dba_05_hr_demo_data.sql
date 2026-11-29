-- S3-DBA-05 (#133): Add idempotent synthetic HR demo data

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