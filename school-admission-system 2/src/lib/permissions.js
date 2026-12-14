export const ROLES = {
  ADMIN: 'admin',
  EMPLOYEE: 'employee',
  APPLICANT: 'applicant',
  PUBLIC: 'public',
};

export function isActiveApplicant(profile) {
  return Boolean(profile && profile.role === ROLES.APPLICANT && profile.is_active === true);
}

export function canAccessApplicantRoute(profile) {
  return isActiveApplicant(profile);
}

export function isActiveAdmin(profile) {
  return Boolean(profile && profile.role === ROLES.ADMIN && profile.is_active === true);
}

export function isActiveEmployee(profile) {
  return Boolean(profile && profile.role === ROLES.EMPLOYEE && profile.is_active === true);
}

export function canAccessAdminRoute(profile) {
  return isActiveAdmin(profile);
}

export function canAccessEmployeeRoute(profile) {
  return isActiveEmployee(profile);
}

export function canApproveOrRejectApplication(profile) {
  return isActiveAdmin(profile);
}

export function canManageUsers(profile) {
  return isActiveAdmin(profile);
}

export function canManageSystemSettings(profile) {
  return isActiveAdmin(profile);
}

export function canViewApplication(profile, application) {
  if (!profile || !profile.is_active) return false;
  if (profile.role === ROLES.ADMIN) return true;
  if (profile.role === ROLES.EMPLOYEE) {
    return application?.submitted_by === profile.id;
  }
  return false;
}

export const APPLICATION_STATUS_META = {
  pending: {
    label: 'Pending Review',
    classes: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  under_review: {
    label: 'Under Review',
    classes: 'bg-blue-50 text-[#2563A6] border border-blue-200',
  },
  approved: {
    label: 'Approved',
    classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  },
  rejected: {
    label: 'Rejected',
    classes: 'bg-red-50 text-red-700 border border-red-200',
  },
  waitlisted: {
    label: 'Waitlisted',
    classes: 'bg-slate-100 text-slate-700 border border-slate-200',
  },
};
