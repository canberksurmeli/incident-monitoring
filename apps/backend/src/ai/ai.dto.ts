import { ChatBodySchema } from "@incident/shared";
import { createZodDto } from "nestjs-zod";

export class ChatDto extends createZodDto(ChatBodySchema) {}
