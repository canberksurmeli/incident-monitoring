import { Module } from "@nestjs/common";
import { ConfigModule } from "./config/config.module";
import { HealthController } from "./health/health.controller";
import { ProducerModule } from "./producer/producer.module";

@Module({
  imports: [ConfigModule, ProducerModule],
  controllers: [HealthController],
})
export class AppModule {}
