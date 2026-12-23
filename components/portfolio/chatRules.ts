import { z } from "zod";

export const chatLimits = { messages: 13, messageCharacters: 4000, bodyCharacters: 24000, inputCharacters: 1500 };
export const conversationSchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(chatLimits.messageCharacters) })).min(1).max(chatLimits.messages),
}).refine(({ messages }) => messages.at(-1)?.role === "user", "The last message must be a question.");
export type ChatMessage = z.infer<typeof conversationSchema>["messages"][number];
