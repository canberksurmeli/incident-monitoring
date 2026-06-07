import { Module } from "@nestjs/common";
import { EventsDataModule } from "../events/events-data.module";
import { LiveStateService } from "./live-state.service";

@Module({
  imports: [EventsDataModule],
  providers: [LiveStateService],
  exports: [LiveStateService],
})
export class StateModule {}
