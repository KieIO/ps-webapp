import { useMemo } from 'react';
import { ROLES } from '@/config/permissions';
import { usePermission } from '@/shared/hooks/usePermission';
import { useAppSelector } from '@/shared/hooks/useAppSelector';
import {
  getMyTaskListColumnDefsForRole,
  getMyTaskListColumnKeysForRole,
  type MyTaskColumnDef,
} from '../utils/myTaskColumns';
import type { MyTaskColumnKey } from '../constants';

/** Table / export columns for Task list boards (Figma compact set). */
export const useMyTaskColumns = (): {
  columnKeys: MyTaskColumnKey[];
  columnDefs: MyTaskColumnDef[];
} => {
  const { role } = usePermission();
  const department = useAppSelector((state) => state.auth.user?.department);

  return useMemo(() => {
    const effectiveRole = role ?? ROLES.EMPLOYEE;
    return {
      columnKeys: getMyTaskListColumnKeysForRole(effectiveRole, department),
      columnDefs: getMyTaskListColumnDefsForRole(effectiveRole, department),
    };
  }, [role, department]);
};
