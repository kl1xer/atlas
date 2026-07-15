export type Role = "OWNER" | "ADMIN" | "MANAGER" | "EMPLOYEE";

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: "Владелец",
  ADMIN: "Администратор",
  MANAGER: "Менеджер",
  EMPLOYEE: "Сотрудник",
};

export const ROLE_ORDER: Record<Role, number> = {
  OWNER: 0,
  ADMIN: 1,
  MANAGER: 2,
  EMPLOYEE: 3,
};

export const ALL_ROLES: Role[] = ["OWNER", "ADMIN", "MANAGER", "EMPLOYEE"];
// Roles that can be assigned to a new invite / existing employee (nobody can promote to OWNER)
export const ASSIGNABLE_ROLES: Role[] = ["ADMIN", "MANAGER", "EMPLOYEE"];

export function isRole(value: string): value is Role {
  return ALL_ROLES.includes(value as Role);
}

/** Can create new projects */
export function canCreateProject(role: Role) {
  return role === "OWNER" || role === "ADMIN";
}

/** Can see every project in the agency, not just assigned ones */
export function canViewAllProjects(role: Role) {
  return role === "OWNER" || role === "ADMIN";
}

/** Can delete a project */
export function canDeleteProject(role: Role) {
  return role === "OWNER" || role === "ADMIN";
}

/** Can edit project fields (name, price, status...). Manager only for assigned projects (checked separately) */
export function canEditProjectDetails(role: Role) {
  return role === "OWNER" || role === "ADMIN" || role === "MANAGER";
}

/** Can add leads to a project they can see */
export function canAddLeads(_role: Role) {
  return true;
}

/** Can assign employees to projects */
export function canAssignMembers(role: Role) {
  return role === "OWNER" || role === "ADMIN";
}

/** Can manage users: invite, change role, block, delete */
export function canManageUsers(role: Role) {
  return role === "OWNER" || role === "ADMIN";
}

/** Can this actor change the target's role / block / delete the target */
export function canActOnUser(actorRole: Role, targetRole: Role) {
  if (!canManageUsers(actorRole)) return false;
  if (targetRole === "OWNER") return actorRole === "OWNER"; // nobody but the Owner touches the Owner
  if (actorRole === "ADMIN" && targetRole === "ADMIN") return false; // admins don't manage other admins
  return true;
}

/** Can view the full activity / audit log */
export function canViewActivityLog(role: Role) {
  return role === "OWNER" || role === "ADMIN";
}

/** Can view the finance dashboard (revenue, expenses, payouts) — sensitive company data */
export function canViewFinance(role: Role) {
  return role === "OWNER" || role === "ADMIN";
}

/** Can record expenses and employee payouts */
export function canManageFinance(role: Role) {
  return role === "OWNER" || role === "ADMIN";
}

/** Can create/edit/delete clients */
export function canManageClients(role: Role) {
  return role === "OWNER" || role === "ADMIN";
}

/** Can use the AI assistant (aggregates company-wide financial/performance data) */
export function canUseAiAssistant(role: Role) {
  return role === "OWNER" || role === "ADMIN";
}

export function roleAtLeast(role: Role, minimum: Role) {
  return ROLE_ORDER[role] <= ROLE_ORDER[minimum];
}
