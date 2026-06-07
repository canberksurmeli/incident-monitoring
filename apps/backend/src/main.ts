import "reflect-metadata";
import { Logger, RequestMethod } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { patchNestJsSwagger } from "nestjs-zod";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/http-exception.filter";
import { APP_CONFIG } from "./config/config.module";
import { AppConfig } from "./config/config.schema";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));

  const config = app.get<AppConfig>(APP_CONFIG);

  app.setGlobalPrefix("api", {
    exclude: [{ path: "metrics", method: RequestMethod.GET }],
  });
  app.enableCors({ origin: config.CORS_ORIGIN, credentials: true });
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();

  // Swagger generated from the zod schemas (one source of truth).
  patchNestJsSwagger();
  const swaggerConfig = new DocumentBuilder()
    .setTitle("Incident Monitoring API")
    .setDescription("REST API for the real-time incident monitoring platform")
    .setVersion("1.0")
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("api/docs", app, document);

  await app.listen(config.PORT);
  new Logger("Bootstrap").log(`Backend listening on :${config.PORT} (docs at /api/docs)`);
}

void bootstrap();
