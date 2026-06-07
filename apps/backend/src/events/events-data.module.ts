import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EventEntity } from "./event.entity";
import { EventRepository } from "./event.repository";

/** Data-only module: the event repository, shared by API, state, and ingestion. */
@Module({
  imports: [TypeOrmModule.forFeature([EventEntity])],
  providers: [EventRepository],
  exports: [EventRepository],
})
export class EventsDataModule {}
