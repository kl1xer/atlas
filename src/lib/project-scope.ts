import type { Prisma } from "@prisma/client";
import { canViewAllProjects, type Role } from "@/lib/permissions";

/**
 * Returns the Prisma `where` clause that scopes the Project table to what a
 * given role is allowed to see:
 * - OWNER / ADMIN see every project in the agency.
 * - MANAGER / EMPLOYEE only see projects they created or were assigned to.
 */
export function projectVisibilityWhere(userId: string, role: Role): Prisma.ProjectWhereInput {
  if (canViewAllProjects(role)) return {};
  return {
    OR: [{ userId }, { members: { some: { userId } } }],
  };
}

/** Whether a specific user can see/act as a member of a specific project (for Manager/Employee scoping) */
export async function isProjectVisibleTo(
  prisma: import("@prisma/client").PrismaClient,
  projectId: string,
  userId: string,
  role: Role
) {
  if (canViewAllProjects(role)) return true;
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      OR: [{ userId }, { members: { some: { userId } } }],
    },
    select: { id: true },
  });
  return !!project;
}
