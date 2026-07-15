export interface Dialog {
  type: "dm" | "group";
  id: string;
  title: string;
  avatarColor: string;
  otherUserId?: string;
  memberCount?: number;
  isOnline: boolean;
  lastMessage: { content: string | null; createdAt: string | Date; isMine: boolean } | null;
  unreadCount: number;
  updatedAt: string | Date;
}

export interface SelectedThread {
  type: "dm" | "group";
  id: string;
  title: string;
  avatarColor: string;
  otherUserId?: string;
}

export interface MessageSearchResult {
  id: string;
  content: string | null;
  createdAt: string | Date;
  senderName: string;
  threadId: string;
  threadType: "dm" | "group";
  threadTitle: string;
}

export interface ThreadMessage {
  id: string;
  content: string | null;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentType: string | null;
  attachmentSize: number | null;
  isEdited: boolean;
  isDeleted: boolean;
  isPinned: boolean;
  createdAt: string | Date;
  senderId: string;
  sender: { id: string; name: string; avatarColor: string };
  replyToId: string | null;
  replyTo: { id: string; content: string | null; sender: { id: string; name: string } } | null;
  isMine: boolean;
  isFavorite: boolean;
  readByOthers: boolean;
}
