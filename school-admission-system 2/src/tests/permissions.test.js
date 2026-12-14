import { describe, expect, it } from 'vitest';
import {
  ROLES,
  canAccessAdminRoute,
  canAccessEmployeeRoute,
  canApproveOrRejectApplication,
  canManageSystemSettings,
  canManageUsers,
  canViewApplication,
} from '../lib/permissions';

describe('Role-Based Access Control (RBAC) Permissions', () => {
  const activeAdmin = { id: 'admin-1', role: ROLES.ADMIN, is_active: true };
  const disabledAdmin = { id: 'admin-2', role: ROLES.ADMIN, is_active: false };
  const activeEmployee = { id: 'emp-1', role: ROLES.EMPLOYEE, is_active: true };
  const otherEmployee = { id: 'emp-2', role: ROLES.EMPLOYEE, is_active: true };
  const disabledEmployee = { id: 'emp-3', role: ROLES.EMPLOYEE, is_active: false };

  it('allows only active admins to access admin routes and functions', () => {
    expect(canAccessAdminRoute(activeAdmin)).toBe(true);
    expect(canApproveOrRejectApplication(activeAdmin)).toBe(true);
    expect(canManageUsers(activeAdmin)).toBe(true);
    expect(canManageSystemSettings(activeAdmin)).toBe(true);

    expect(canAccessAdminRoute(disabledAdmin)).toBe(false);
    expect(canAccessAdminRoute(activeEmployee)).toBe(false);
    expect(canApproveOrRejectApplication(activeEmployee)).toBe(false);
    expect(canManageUsers(activeEmployee)).toBe(false);
    expect(canManageSystemSettings(activeEmployee)).toBe(false);
    expect(canAccessAdminRoute(null)).toBe(false);
  });

  it('allows only active employees to access employee routes', () => {
    expect(canAccessEmployeeRoute(activeEmployee)).toBe(true);
    expect(canAccessEmployeeRoute(disabledEmployee)).toBe(false);
    expect(canAccessEmployeeRoute(activeAdmin)).toBe(false);
    expect(canAccessEmployeeRoute(null)).toBe(false);
  });

  it('restricts employees to viewing only applications they submitted', () => {
    const appByEmp1 = { id: 'app-1', submitted_by: 'emp-1' };
    const appByEmp2 = { id: 'app-2', submitted_by: 'emp-2' };
    const publicApp = { id: 'app-3', submitted_by: null };

    expect(canViewApplication(activeAdmin, appByEmp1)).toBe(true);
    expect(canViewApplication(activeAdmin, publicApp)).toBe(true);

    expect(canViewApplication(activeEmployee, appByEmp1)).toBe(true);
    expect(canViewApplication(activeEmployee, appByEmp2)).toBe(false);
    expect(canViewApplication(activeEmployee, publicApp)).toBe(false);
    expect(canViewApplication(otherEmployee, appByEmp1)).toBe(false);
    expect(canViewApplication(disabledEmployee, appByEmp1)).toBe(false);
  });
});
