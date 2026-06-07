import { z } from "zod";

export enum ChatRole {
  USER = "user",
  ASSISTANT = "assistant",
}

export const ChatRoleSchema = z.nativeEnum(ChatRole);

export const ChatMessageSchema = z.object({
  role: ChatRoleSchema,
  content: z.string().min(1),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const ChatBodySchema = z.object({
  message: z.string().min(1),
  history: z.array(ChatMessageSchema).optional(),
});
export type ChatBody = z.infer<typeof ChatBodySchema>;

export const ChatResponseSchema = z.object({
  answer: z.string(),
});
export type ChatResponse = z.infer<typeof ChatResponseSchema>;
