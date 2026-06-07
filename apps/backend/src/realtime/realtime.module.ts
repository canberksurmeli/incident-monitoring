import { Module } from "@nestjs/common";
import { TokenModule } from "../auth/token.module";
import { StateModule } from "../state/state.module";
import { RealtimeGateway } from "./realtime.gateway";
import { RealtimeService } from "./realtime.service";

@Module({
  imports: [StateModule, TokenModule],
  providers: [RealtimeService, RealtimeGateway],
  exports: [RealtimeService],
})
export class RealtimeModule {}
