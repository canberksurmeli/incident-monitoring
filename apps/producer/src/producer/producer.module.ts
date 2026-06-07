import { Module } from "@nestjs/common";
import { EventGeneratorService } from "../events/event-generator.service";
import { KafkaProducerService } from "../kafka/kafka-producer.service";
import { ProducerController } from "./producer.controller";
import { ProducerService } from "./producer.service";

@Module({
  controllers: [ProducerController],
  providers: [EventGeneratorService, KafkaProducerService, ProducerService],
})
export class ProducerModule {}
