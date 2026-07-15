import { z } from "zod";

export const projectStatusEnum = z.enum(["ACTIVE", "PAUSED", "COMPLETED"]);

export const createProjectSchema = z.object({
  name: z.string().min(2, "Введите название проекта").max(80),
  client: z.string().min(2, "Введите название клиента").max(80),
  pricePerLead: z.coerce.number().positive("Цена должна быть больше нуля"),
  status: projectStatusEnum.default("ACTIVE"),
  startDate: z.coerce.date(),
  notes: z.string().max(2000).optional().or(z.literal("")),
  color: z.string().default("#4F7CFF"),
  tags: z.array(z.string()).optional().default([]),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.partial().extend({
  id: z.string().min(1),
});

export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const addLeadsSchema = z.object({
  projectId: z.string().min(1),
  quantity: z.coerce.number().int().positive("Введите количество больше нуля"),
});

export type AddLeadsInput = z.infer<typeof addLeadsSchema>;

export const registerSchema = z
  .object({
    name: z.string().min(2, "Введите имя").max(60),
    email: z.string().email("Некорректный email"),
    password: z.string().min(6, "Минимум 6 символов"),
    confirmPassword: z.string().min(6),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Пароли не совпадают",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email("Некорректный email"),
  password: z.string().min(1, "Введите пароль"),
});

export type LoginInput = z.infer<typeof loginSchema>;
