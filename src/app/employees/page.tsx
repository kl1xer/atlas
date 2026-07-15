import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isRole, canManageUsers } from "@/lib/permissions";
import { EmployeesClient } from "@/components/employees/EmployeesClient";

export default async function EmployeesPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const user = session.user as { role?: string };
  const role = isRole(user.role ?? "") ? user.role! : "EMPLOYEE";

  if (!canManageUsers(role)) redirect("/dashboard");

  return <EmployeesClient currentRole={role} />;
}
