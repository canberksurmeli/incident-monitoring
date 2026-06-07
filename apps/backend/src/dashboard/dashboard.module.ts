import { Module } from "@nestjs/common";
import { StateModule } from "../state/state.module";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";

@Module({
  imports: [StateModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
