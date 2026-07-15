import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ChatClient } from "@/components/chat/ChatClient";

export default async function ChatPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  return <ChatClient />;
}
