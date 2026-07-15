import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import type { ProjectWithRelations } from "@/types";
import { isRole } from "@/lib/permissions";
import { projectVisibilityWhere } from "@/lib/project-scope";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const user = session.user as { id: string; role?: string };
  const role = isRole(user.role ?? "") ? user.role! : "EMPLOYEE";

  const projects = (await prisma.project.findMany({
    where: projectVisibilityWhere(user.id, role),
    include: { leadEntries: true, tags: true, files: true },
    orderBy: { createdAt: "desc" },
  })) as unknown as ProjectWithRelations[];

  return <DashboardClient projects={projects} currentRole={role} />;
}
