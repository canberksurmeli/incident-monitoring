import { Module } from "@nestjs/common";
import { RealtimeModule } from "../realtime/realtime.module";
import { StateModule } from "../state/state.module";
import { EventsController } from "./events.controller";
import { EventsService } from "./events.service";
import { EventsDataModule } from "./events-data.module";

@Module({
  imports: [EventsDataModule, StateModule, RealtimeModule],
  controllers: [EventsController],
  providers: [EventsService],
})
export class EventsModule {}
