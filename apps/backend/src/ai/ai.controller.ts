import { ChatResponse } from "@incident/shared";
import { Body, Controller, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ChatDto } from "./ai.dto";
import { AiService } from "./ai.service";

@ApiTags("ai")
@ApiBearerAuth()
@Controller("ai")
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post("chat")
  @ApiOperation({ summary: "Ask the grounded, read-only incident assistant" })
  chat(@Body() body: ChatDto): Promise<ChatResponse> {
    return this.ai.chat(body);
  }
}
