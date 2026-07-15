import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isRole, canViewActivityLog } from "@/lib/permissions";
import { ActivityClient } from "@/components/activity/ActivityClient";

export default async function ActivityPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const user = session.user as { role?: string };
  const role = isRole(user.role ?? "") ? user.role! : "EMPLOYEE";

  if (!canViewActivityLog(role)) redirect("/dashboard");

  return <ActivityClient />;
}
