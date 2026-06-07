import { Module } from "@nestjs/common";
import { DeadLetterService } from "./dead-letter.service";

/** Dead-letter producer, used by the ingestion pipeline to quarantine messages. */
@Module({
  providers: [DeadLetterService],
  exports: [DeadLetterService],
})
export class KafkaProducerModule {}
