import { type MiddlewareConsumer, Module, type NestModule } from "@nestjs/common";
import { APP_GUARD, APP_PIPE } from "@nestjs/core";
import { WinstonModule } from "nest-winston";
import { ZodValidationPipe } from "nestjs-zod";
import { AiModule } from "./ai/ai.module";
import { AuthModule } from "./auth/auth.module";
import { JwtAuthGuard } from "./auth/jwt-auth.guard";
import { RolesGuard } from "./auth/roles.guard";
import { CorrelationMiddleware } from "./common/correlation.middleware";
import { APP_CONFIG, ConfigModule } from "./config/config.module";
import { AppConfig } from "./config/config.schema";
import { DashboardModule } from "./dashboard/dashboard.module";
import { DatabaseModule } from "./database/database.module";
import { EventsModule } from "./events/events.module";
import { HealthModule } from "./health/health.module";
import { KafkaModule } from "./kafka/kafka.module";
import { ObservabilityModule } from "./observability/observability.module";
import { buildWinstonOptions } from "./observability/winston.config";
import { RealtimeModule } from "./realtime/realtime.module";
import { RedisModule } from "./redis/redis.module";

@Module({
  imports: [
    ConfigModule,
    WinstonModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => buildWinstonOptions(config),
    }),
    ObservabilityModule,
    RedisModule,
    DatabaseModule,
    AuthModule,
    EventsModule,
    DashboardModule,
    RealtimeModule,
    KafkaModule,
    AiModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationMiddleware).forRoutes("*");
  }
}
