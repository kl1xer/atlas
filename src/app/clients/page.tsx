import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isRole } from "@/lib/permissions";
import { ClientsClient } from "@/components/clients/ClientsClient";

export default async function ClientsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const user = session.user as { role?: string };
  const role = isRole(user.role ?? "") ? user.role! : "EMPLOYEE";

  return <ClientsClient currentRole={role} />;
}
