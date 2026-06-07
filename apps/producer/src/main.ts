import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ZodExceptionFilter } from "./common/zod-exception.filter";
import { APP_CONFIG } from "./config/config.module";
import { AppConfig } from "./config/config.schema";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  // Demo control API: allow the dashboard's "Simulate Event" button to call it.
  app.enableCors({ origin: true });
  app.useGlobalFilters(new ZodExceptionFilter());
  const config = app.get<AppConfig>(APP_CONFIG);
  await app.listen(config.PORT);
  Logger.log(`Producer control API listening on :${config.PORT}`, "Bootstrap");
}

void bootstrap();
