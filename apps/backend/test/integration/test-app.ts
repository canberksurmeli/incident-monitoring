import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { APP_GUARD, APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { TypeOrmModule } from "@nestjs/typeorm";
import { PostgreSqlContainer, StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { RedisContainer, StartedRedisContainer } from "@testcontainers/redis";
import { ZodValidationPipe } from "nestjs-zod";
import { AuthModule } from "../../src/auth/auth.module";
import { JwtAuthGuard } from "../../src/auth/jwt-auth.guard";
import { RolesGuard } from "../../src/auth/roles.guard";
import { UserEntity } from "../../src/auth/user.entity";
import { HttpExceptionFilter } from "../../src/common/http-exception.filter";
import { ConfigModule } from "../../src/config/config.module";
import { DashboardModule } from "../../src/dashboard/dashboard.module";
import { EventEntity } from "../../src/events/event.entity";
import { EventsModule } from "../../src/events/events.module";
import { RealtimeGateway } from "../../src/realtime/realtime.gateway";
import { RealtimeService } from "../../src/realtime/realtime.service";
import { RedisModule } from "../../src/redis/redis.module";

export interface TestContext {
  readonly app: INestApplication;
  readonly postgres: StartedPostgreSqlContainer;
  readonly redis: StartedRedisContainer;
}

/** No-op realtime so status updates don't open a socket or schedule timers. */
const realtimeStub = {
  emitEventCreated: () => undefined,
  emitEventUpdated: () => undefined,
};

/**
 * Boots the real API (controllers → services → repository) against throwaway
 * Postgres and Redis containers. Kafka, the realtime gateway and AI are excluded;
 * everything else (global zod pipe, JWT + roles guards, exception filter) matches
 * production wiring so the HTTP stack is exercised end-to-end.
 */
export async function startTestApp(): Promise<TestContext> {
  const postgres = await new PostgreSqlContainer("postgres:16-alpine").start();
  const redis = await new RedisContainer("redis:7-alpine").start();

  // Config is parsed from process.env at module init, so point it at the
  // containers before building the module.
  process.env.POSTGRES_HOST = postgres.getHost();
  process.env.POSTGRES_PORT = String(postgres.getPort());
  process.env.POSTGRES_USER = postgres.getUsername();
  process.env.POSTGRES_PASSWORD = postgres.getPassword();
  process.env.POSTGRES_DB = postgres.getDatabase();
  process.env.REDIS_HOST = redis.getHost();
  process.env.REDIS_PORT = String(redis.getPort());
  process.env.JWT_SECRET = "integration-test-secret";

  const moduleRef = await Test.createTestingModule({
    imports: [
      ConfigModule,
      RedisModule,
      TypeOrmModule.forRoot({
        type: "postgres",
        host: postgres.getHost(),
        port: postgres.getPort(),
        username: postgres.getUsername(),
        password: postgres.getPassword(),
        database: postgres.getDatabase(),
        entities: [EventEntity, UserEntity],
        // Create the schema from the entities for the throwaway test DB (the app
        // uses explicit migrations; the resulting tables are equivalent).
        synchronize: true,
        logging: false,
      }),
      AuthModule,
      EventsModule,
      DashboardModule,
    ],
    providers: [
      { provide: APP_PIPE, useClass: ZodValidationPipe },
      { provide: APP_GUARD, useClass: JwtAuthGuard },
      { provide: APP_GUARD, useClass: RolesGuard },
    ],
  })
    .overrideProvider(RealtimeService)
    .useValue(realtimeStub)
    .overrideProvider(RealtimeGateway)
    .useValue({})
    .compile();

  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix("api");
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();

  return { app, postgres, redis };
}

export async function stopTestApp(ctx: TestContext | undefined): Promise<void> {
  if (!ctx) {
    return;
  }
  await ctx.app.close();
  await ctx.postgres.stop();
  await ctx.redis.stop();
}
