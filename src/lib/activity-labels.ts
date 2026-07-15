// Pure constant, safe to import from both Server and Client Components.
// Kept in a separate file from src/lib/activity.ts so that Client Components
// (e.g. ActivityClient) never pull in server-only code like next/headers.

export const ACTIVITY_LABELS: Record<string, string> = {
  LOGIN: "Вход в систему",
  LOGOUT: "Выход из системы",
  REGISTER: "Регистрация",
  PROJECT_CREATE: "Создание проекта",
  PROJECT_UPDATE: "Изменение проекта",
  PROJECT_DELETE: "Удаление проекта",
  LEADS_ADD: "Добавление лидов",
  ROLE_CHANGE: "Изменение роли",
  USER_BLOCK: "Блокировка пользователя",
  USER_UNBLOCK: "Разблокировка пользователя",
  USER_DELETE: "Удаление пользователя",
  USER_INVITE: "Приглашение сотрудника",
  FILE_SEND: "Отправка файла",
  GROUP_CREATE: "Создание группы",
  MEMBER_ASSIGN: "Назначение на проект",
  EXPENSE_ADD: "Добавление расхода",
  PAYOUT_ADD: "Выплата сотруднику",
  CLIENT_CREATE: "Добавление клиента",
  CLIENT_UPDATE: "Изменение клиента",
  CLIENT_DELETE: "Удаление клиента",
  CLIENT_PAYMENT: "Платёж клиента",
  TASK_CREATE: "Создание задачи",
  TASK_UPDATE: "Изменение задачи",
  TASK_DELETE: "Удаление задачи",
  CALENDAR_EVENT_CREATE: "Создание события в календаре",
};
