import { Module } from "@nestjs/common";
import { IngestionModule } from "../ingestion/ingestion.module";
import { KafkaConsumerService } from "./kafka-consumer.service";

/** The Kafka consumer side: runs the consume loop into the ingestion pipeline. */
@Module({
  imports: [IngestionModule],
  providers: [KafkaConsumerService],
})
export class KafkaModule {}
