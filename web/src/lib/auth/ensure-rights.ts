import { supabaseAdmin } from '@/lib/supabase/admin';
import { JOBHISTORY_RIGHTS } from '@/lib/jobhistory/rights';

// Makes sure "View Salary (in Job History)" exists in rights_catalogue, so the Human Resources list of the Rights
// dialog always offers it (privacy: a plain User must not see salaries unless an Admin grants it, RA 10173).
// No SQL file: the row is added from the app, once, the first time it is missing. If the insert is refused
// (for example right_id is not auto-numbered) the problem is logged and the dialog still opens.

const HR_MODULE_ID = 3; // rights_catalogue.module_id of Human Resources (see rights-layout.ts)

export async function ensureSalaryRight(): Promise<void> {
  try {
    const name = JOBHISTORY_RIGHTS.salary;
    const found = await supabaseAdmin.from('rights_catalogue').select('right_id').eq('right_name', name).limit(1);
    if (found.error) throw found.error;
    if ((found.data?.length ?? 0) > 0) return;

    const { error } = await supabaseAdmin.from('rights_catalogue').insert({
      module_id: HR_MODULE_ID,
      right_name: name,
      description: 'See the Salary column and field in Job History. Needs "View Job History" as well.',
    });
    if (error) throw error;
  } catch (e) {
    const err = e as { message?: string; code?: string };
    console.error('[rights] could not add the salary right to rights_catalogue:', err.message, err.code);
  }
}
