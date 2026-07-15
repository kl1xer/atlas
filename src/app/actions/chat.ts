"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser, getCurrentUserSafe } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { isOnline } from "@/lib/utils";

const MAX_ATTACHMENT_SIZE = 8 * 1024 * 1024; // 8MB

function orderedPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

async function assertGroupMember(groupId: string, userId: string) {
  const member = await prisma.groupMember.findUnique({ where: { groupId_userId: { groupId, userId } } });
  if (!member) throw new Error("NOT_A_MEMBER");
  return member;
}

// ---------------------------------------------------------------------------
// Conversation / dialog list
// ---------------------------------------------------------------------------

export async function listDialogs() {
  const actor = await requireCurrentUser();

  const [conversations, groupMemberships] = await Promise.all([
    prisma.conversation.findMany({
      where: { OR: [{ userAId: actor.id }, { userBId: actor.id }] },
      include: {
        userA: { select: { id: true, name: true, avatarColor: true, lastSeenAt: true } },
        userB: { select: { id: true, name: true, avatarColor: true, lastSeenAt: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    }),
    prisma.groupMember.findMany({
      where: { userId: actor.id },
      include: {
        group: {
          include: {
            messages: { orderBy: { createdAt: "desc" }, take: 1 },
            _count: { select: { members: true } },
          },
        },
      },
    }),
  ]);

  const dmDialogs = await Promise.all(
    conversations.map(async (c) => {
      const other = c.userAId === actor.id ? c.userB : c.userA;
      const unreadCount = await prisma.message.count({
        where: {
          conversationId: c.id,
          senderId: { not: actor.id },
          isDeleted: false,
          reads: { none: { userId: actor.id } },
        },
      });
      const lastMessage = c.messages[0];
      return {
        type: "dm" as const,
        id: c.id,
        title: other.name,
        avatarColor: other.avatarColor,
        otherUserId: other.id,
        isOnline: isOnline(other.lastSeenAt),
        lastMessage: lastMessage
          ? { content: lastMessage.content, createdAt: lastMessage.createdAt, isMine: lastMessage.senderId === actor.id }
          : null,
        unreadCount,
        updatedAt: lastMessage?.createdAt ?? c.createdAt,
      };
    })
  );

  const groupDialogs = await Promise.all(
    groupMemberships.map(async (gm) => {
      const unreadCount = await prisma.message.count({
        where: {
          groupId: gm.group.id,
          senderId: { not: actor.id },
          isDeleted: false,
          reads: { none: { userId: actor.id } },
        },
      });
      const lastMessage = gm.group.messages[0];
      return {
        type: "group" as const,
        id: gm.group.id,
        title: gm.group.name,
        avatarColor: gm.group.avatarColor,
        memberCount: gm.group._count.members,
        isOnline: false,
        lastMessage: lastMessage
          ? { content: lastMessage.content, createdAt: lastMessage.createdAt, isMine: lastMessage.senderId === actor.id }
          : null,
        unreadCount,
        updatedAt: lastMessage?.createdAt ?? gm.group.createdAt,
      };
    })
  );

  return [...dmDialogs, ...groupDialogs].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export async function getUnreadTotal() {
  const actor = await getCurrentUserSafe();
  if (!actor) return 0;
  const count = await prisma.message.count({
    where: {
      isDeleted: false,
      senderId: { not: actor.id },
      reads: { none: { userId: actor.id } },
      OR: [
        { conversation: { OR: [{ userAId: actor.id }, { userBId: actor.id }] } },
        { group: { members: { some: { userId: actor.id } } } },
      ],
    },
  });
  return count;
}

export async function searchPeople(query: string) {
  const actor = await requireCurrentUser();
  if (!query.trim()) {
    return prisma.user.findMany({
      where: { id: { not: actor.id }, isBlocked: false },
      select: { id: true, name: true, email: true, avatarColor: true, lastSeenAt: true },
      orderBy: { name: "asc" },
      take: 30,
    });
  }
  return prisma.user.findMany({
    where: {
      id: { not: actor.id },
      isBlocked: false,
      OR: [{ name: { contains: query } }, { email: { contains: query } }],
    },
    select: { id: true, name: true, email: true, avatarColor: true, lastSeenAt: true },
    take: 30,
  });
}

export async function getOrCreateConversation(otherUserId: string) {
  const actor = await requireCurrentUser();
  const [userAId, userBId] = orderedPair(actor.id, otherUserId);

  const conversation = await prisma.conversation.upsert({
    where: { userAId_userBId: { userAId, userBId } },
    create: { userAId, userBId },
    update: {},
  });

  return conversation.id;
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

export async function getThread(target: { conversationId?: string; groupId?: string }) {
  const actor = await requireCurrentUser();

  if (target.groupId) await assertGroupMember(target.groupId, actor.id);
  if (target.conversationId) {
    const convo = await prisma.conversation.findFirst({
      where: { id: target.conversationId, OR: [{ userAId: actor.id }, { userBId: actor.id }] },
    });
    if (!convo) throw new Error("NOT_FOUND");
  }

  const where = target.groupId ? { groupId: target.groupId } : { conversationId: target.conversationId };

  const [messages, pinned] = await Promise.all([
    prisma.message.findMany({
      where,
      include: {
        sender: { select: { id: true, name: true, avatarColor: true } },
        replyTo: { include: { sender: { select: { id: true, name: true } } } },
        reads: true,
      },
      orderBy: { createdAt: "asc" },
      take: 200,
    }),
    prisma.pinnedMessage.findFirst({
      where: target.groupId ? { groupId: target.groupId } : { conversationId: target.conversationId },
      include: { message: { include: { sender: { select: { id: true, name: true } } } } },
    }),
  ]);

  // Mark all messages from others as read
  const unreadIds = messages
    .filter((m) => m.senderId !== actor.id && !m.reads.some((r) => r.userId === actor.id))
    .map((m) => m.id);
  if (unreadIds.length > 0) {
    await prisma.messageRead.createMany({
      data: unreadIds.map((messageId) => ({ messageId, userId: actor.id })),
      skipDuplicates: true,
    });
  }

  const favorites = await prisma.favoriteMessage.findMany({ where: { userId: actor.id } });
  const favoriteIds = new Set(favorites.map((f) => f.messageId));

  return {
    messages: messages.map((m) => ({
      ...m,
      isMine: m.senderId === actor.id,
      isFavorite: favoriteIds.has(m.id),
      readByOthers: m.reads.some((r) => r.userId !== actor.id),
    })),
    pinned: pinned
      ? { id: pinned.message.id, content: pinned.message.content, senderName: pinned.message.sender.name }
      : null,
  };
}

export async function sendMessage(input: {
  conversationId?: string;
  groupId?: string;
  content?: string;
  replyToId?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentSize?: number;
}) {
  const actor = await requireCurrentUser();

  if (!input.content?.trim() && !input.attachmentUrl) {
    return { success: false as const, error: "Сообщение не может быть пустым" };
  }
  if (input.attachmentSize && input.attachmentSize > MAX_ATTACHMENT_SIZE) {
    return { success: false as const, error: "Файл слишком большой (максимум 8MB)" };
  }

  if (input.groupId) await assertGroupMember(input.groupId, actor.id);
  if (input.conversationId) {
    const convo = await prisma.conversation.findFirst({
      where: { id: input.conversationId, OR: [{ userAId: actor.id }, { userBId: actor.id }] },
    });
    if (!convo) return { success: false as const, error: "Диалог не найден" };
  }
  if (!input.groupId && !input.conversationId) {
    return { success: false as const, error: "Не указан получатель" };
  }

  const message = await prisma.message.create({
    data: {
      content: input.content?.trim() || null,
      senderId: actor.id,
      conversationId: input.conversationId,
      groupId: input.groupId,
      replyToId: input.replyToId,
      attachmentUrl: input.attachmentUrl,
      attachmentName: input.attachmentName,
      attachmentType: input.attachmentType,
      attachmentSize: input.attachmentSize,
    },
    include: { sender: { select: { id: true, name: true, avatarColor: true } } },
  });

  if (input.attachmentUrl) {
    await logActivity(actor.id, "FILE_SEND", `Файл «${input.attachmentName}» в чат`);
  }

  await prisma.typingIndicator.deleteMany({
    where: { userId: actor.id, conversationId: input.conversationId ?? null, groupId: input.groupId ?? null },
  });

  revalidatePath("/chat");
  return { success: true as const, message };
}

export async function editMessage(messageId: string, content: string) {
  const actor = await requireCurrentUser();
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message || message.senderId !== actor.id) {
    return { success: false as const, error: "Нельзя редактировать это сообщение" };
  }
  await prisma.message.update({ where: { id: messageId }, data: { content, isEdited: true } });
  revalidatePath("/chat");
  return { success: true as const };
}

export async function deleteMessage(messageId: string) {
  const actor = await requireCurrentUser();
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message || message.senderId !== actor.id) {
    return { success: false as const, error: "Нельзя удалить это сообщение" };
  }
  await prisma.message.update({
    where: { id: messageId },
    data: { isDeleted: true, content: null, attachmentUrl: null },
  });
  revalidatePath("/chat");
  return { success: true as const };
}

export async function forwardMessage(messageId: string, target: { conversationId?: string; groupId?: string }) {
  await requireCurrentUser();
  const original = await prisma.message.findUnique({ where: { id: messageId } });
  if (!original) return { success: false as const, error: "Сообщение не найдено" };

  return sendMessage({
    conversationId: target.conversationId,
    groupId: target.groupId,
    content: original.content ?? undefined,
    attachmentUrl: original.attachmentUrl ?? undefined,
    attachmentName: original.attachmentName ?? undefined,
    attachmentType: original.attachmentType ?? undefined,
    attachmentSize: original.attachmentSize ?? undefined,
  });
}

export async function togglePinMessage(messageId: string, target: { conversationId?: string; groupId?: string }) {
  const actor = await requireCurrentUser();
  const existing = await prisma.pinnedMessage.findUnique({ where: { messageId } });

  if (existing) {
    await prisma.pinnedMessage.delete({ where: { messageId } });
    await prisma.message.update({ where: { id: messageId }, data: { isPinned: false } });
    revalidatePath("/chat");
    return { success: true as const, pinned: false };
  }

  // Only one pinned message per thread — replace existing
  await prisma.pinnedMessage.deleteMany({
    where: target.groupId ? { groupId: target.groupId } : { conversationId: target.conversationId },
  });

  await prisma.pinnedMessage.create({
    data: {
      messageId,
      conversationId: target.conversationId,
      groupId: target.groupId,
      pinnedById: actor.id,
    },
  });
  await prisma.message.update({ where: { id: messageId }, data: { isPinned: true } });

  revalidatePath("/chat");
  return { success: true as const, pinned: true };
}

export async function toggleFavoriteMessage(messageId: string) {
  const actor = await requireCurrentUser();
  const existing = await prisma.favoriteMessage.findUnique({
    where: { messageId_userId: { messageId, userId: actor.id } },
  });

  if (existing) {
    await prisma.favoriteMessage.delete({ where: { id: existing.id } });
    return { success: true as const, favorite: false };
  }

  await prisma.favoriteMessage.create({ data: { messageId, userId: actor.id } });
  return { success: true as const, favorite: true };
}

export async function getFavoriteMessages() {
  const actor = await requireCurrentUser();
  const favorites = await prisma.favoriteMessage.findMany({
    where: { userId: actor.id },
    include: {
      message: { include: { sender: { select: { id: true, name: true, avatarColor: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });
  return favorites.map((f) => f.message);
}

export async function searchMessages(query: string) {
  const actor = await requireCurrentUser();
  if (!query.trim()) return [];

  const messages = await prisma.message.findMany({
    where: {
      isDeleted: false,
      content: { contains: query },
      OR: [
        { conversation: { OR: [{ userAId: actor.id }, { userBId: actor.id }] } },
        { group: { members: { some: { userId: actor.id } } } },
      ],
    },
    include: {
      sender: { select: { id: true, name: true } },
      conversation: { include: { userA: true, userB: true } },
      group: true,
    },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  return messages.map((m) => ({
    id: m.id,
    content: m.content,
    createdAt: m.createdAt,
    senderName: m.sender.name,
    threadId: m.groupId ?? m.conversationId!,
    threadType: m.groupId ? ("group" as const) : ("dm" as const),
    threadTitle: m.group
      ? m.group.name
      : m.conversation
      ? m.conversation.userAId === actor.id
        ? m.conversation.userB.name
        : m.conversation.userA.name
      : "",
  }));
}

// ---------------------------------------------------------------------------
// Typing indicator
// ---------------------------------------------------------------------------

export async function setTyping(target: { conversationId?: string; groupId?: string }) {
  const actor = await requireCurrentUser();
  await prisma.typingIndicator.upsert({
    where: {
      userId_conversationId_groupId: {
        userId: actor.id,
        conversationId: target.conversationId ?? null,
        groupId: target.groupId ?? null,
      },
    },
    create: {
      userId: actor.id,
      conversationId: target.conversationId,
      groupId: target.groupId,
    },
    update: { updatedAt: new Date() },
  });
  return { success: true as const };
}

export async function getTypingUsers(target: { conversationId?: string; groupId?: string }) {
  const actor = await requireCurrentUser();
  const cutoff = new Date(Date.now() - 4000);

  const indicators = await prisma.typingIndicator.findMany({
    where: {
      conversationId: target.conversationId ?? null,
      groupId: target.groupId ?? null,
      updatedAt: { gte: cutoff },
      userId: { not: actor.id },
    },
    include: { user: { select: { name: true } } },
  });

  return indicators.map((i) => i.user.name);
}

// ---------------------------------------------------------------------------
// Groups
// ---------------------------------------------------------------------------

export async function createGroup(input: { name: string; memberIds: string[]; avatarColor?: string }) {
  const actor = await requireCurrentUser();
  if (!input.name.trim()) return { success: false as const, error: "Введите название группы" };

  const group = await prisma.group.create({
    data: {
      name: input.name.trim(),
      avatarColor: input.avatarColor ?? "#8B5CF6",
      createdById: actor.id,
      members: {
        create: [
          { userId: actor.id, isAdmin: true },
          ...Array.from(new Set(input.memberIds.filter((id) => id !== actor.id))).map((userId) => ({ userId })),
        ],
      },
    },
  });

  await logActivity(actor.id, "GROUP_CREATE", `Группа «${group.name}»`);
  revalidatePath("/chat");
  return { success: true as const, groupId: group.id };
}

export async function renameGroup(groupId: string, name: string) {
  const actor = await requireCurrentUser();
  const membership = await assertGroupMember(groupId, actor.id).catch(() => null);
  if (!membership?.isAdmin) return { success: false as const, error: "Только администратор группы может это сделать" };

  await prisma.group.update({ where: { id: groupId }, data: { name } });
  revalidatePath("/chat");
  return { success: true as const };
}

export async function updateGroupColor(groupId: string, avatarColor: string) {
  const actor = await requireCurrentUser();
  const membership = await assertGroupMember(groupId, actor.id).catch(() => null);
  if (!membership?.isAdmin) return { success: false as const, error: "Только администратор группы может это сделать" };

  await prisma.group.update({ where: { id: groupId }, data: { avatarColor } });
  revalidatePath("/chat");
  return { success: true as const };
}

export async function getGroupMembers(groupId: string) {
  await requireCurrentUser();
  const members = await prisma.groupMember.findMany({
    where: { groupId },
    include: { user: { select: { id: true, name: true, email: true, avatarColor: true, lastSeenAt: true } } },
    orderBy: { joinedAt: "asc" },
  });
  return members.map((m) => ({ ...m.user, isAdmin: m.isAdmin, isOnline: isOnline(m.user.lastSeenAt) }));
}

export async function addGroupMembers(groupId: string, userIds: string[]) {
  const actor = await requireCurrentUser();
  const membership = await assertGroupMember(groupId, actor.id).catch(() => null);
  if (!membership?.isAdmin) return { success: false as const, error: "Только администратор группы может это сделать" };

  await prisma.groupMember.createMany({
    data: userIds.map((userId) => ({ groupId, userId })),
    skipDuplicates: true,
  });
  revalidatePath("/chat");
  return { success: true as const };
}

export async function removeGroupMember(groupId: string, userId: string) {
  const actor = await requireCurrentUser();
  const membership = await assertGroupMember(groupId, actor.id).catch(() => null);
  if (!membership?.isAdmin && actor.id !== userId) {
    return { success: false as const, error: "Только администратор группы может это сделать" };
  }

  await prisma.groupMember.delete({ where: { groupId_userId: { groupId, userId } } });
  revalidatePath("/chat");
  return { success: true as const };
}

export async function setGroupAdmin(groupId: string, userId: string, isAdmin: boolean) {
  const actor = await requireCurrentUser();
  const membership = await assertGroupMember(groupId, actor.id).catch(() => null);
  if (!membership?.isAdmin) return { success: false as const, error: "Только администратор группы может это сделать" };

  await prisma.groupMember.update({ where: { groupId_userId: { groupId, userId } }, data: { isAdmin } });
  revalidatePath("/chat");
  return { success: true as const };
}
