import { ChatResponseSchema, type ChatMessage } from "@incident/shared";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "../lib/api-client";

interface ChatVars {
  readonly message: string;
  readonly history: ChatMessage[];
}

export function useChat() {
  return useMutation({
    mutationFn: ({ message, history }: ChatVars) =>
      apiRequest("/ai/chat", {
        method: "POST",
        body: { message, history },
        schema: ChatResponseSchema,
      }),
  });
}
