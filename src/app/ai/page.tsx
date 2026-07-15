import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isRole, canUseAiAssistant } from "@/lib/permissions";
import { AiClient } from "@/components/ai/AiClient";

export default async function AiPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const user = session.user as { role?: string };
  const role = isRole(user.role ?? "") ? user.role! : "EMPLOYEE";

  if (!canUseAiAssistant(role)) redirect("/dashboard");

  return <AiClient />;
}
