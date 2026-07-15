import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProjectDetailClient } from "@/components/project/ProjectDetailClient";
import type { ProjectWithRelations } from "@/types";
import { isRole } from "@/lib/permissions";
import { projectVisibilityWhere } from "@/lib/project-scope";

export default async function ProjectPage({ params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const user = session.user as { id: string; role?: string };
  const role = isRole(user.role ?? "") ? user.role! : "EMPLOYEE";

  const project = (await prisma.project.findFirst({
    where: { id: params.id, ...projectVisibilityWhere(user.id, role) },
    include: { leadEntries: true, tags: true, files: true, members: { include: { user: true } } },
  })) as unknown as (ProjectWithRelations & {
    members: { user: { id: string; name: string; email: string; avatarColor: string } }[];
  }) | null;

  if (!project) notFound();

  return <ProjectDetailClient project={project} currentRole={role} />;
}
