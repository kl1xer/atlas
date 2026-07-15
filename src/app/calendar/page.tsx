import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { CalendarClient } from "@/components/calendar/CalendarClient";

export default async function CalendarPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  return <CalendarClient />;
}
