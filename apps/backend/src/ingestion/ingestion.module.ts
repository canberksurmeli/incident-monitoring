import { Module } from "@nestjs/common";
import { EventsDataModule } from "../events/events-data.module";
import { KafkaProducerModule } from "../kafka/kafka-producer.module";
import { RealtimeModule } from "../realtime/realtime.module";
import { StateModule } from "../state/state.module";
import { EventIngestionService } from "./event-ingestion.service";

@Module({
  imports: [EventsDataModule, StateModule, RealtimeModule, KafkaProducerModule],
  providers: [EventIngestionService],
  exports: [EventIngestionService],
})
export class IngestionModule {}
