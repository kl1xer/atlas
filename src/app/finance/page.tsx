import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isRole, canViewFinance } from "@/lib/permissions";
import { FinanceClient } from "@/components/finance/FinanceClient";

export default async function FinancePage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const user = session.user as { role?: string };
  const role = isRole(user.role ?? "") ? user.role! : "EMPLOYEE";

  if (!canViewFinance(role)) redirect("/dashboard");

  return <FinanceClient />;
}
