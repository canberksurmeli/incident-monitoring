import { LoginBodySchema } from "@incident/shared";
import { createZodDto } from "nestjs-zod";

export class LoginDto extends createZodDto(LoginBodySchema) {}
