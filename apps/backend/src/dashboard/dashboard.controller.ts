import { DashboardSummary, ServiceHealth } from "@incident/shared";
import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { DashboardService } from "./dashboard.service";

@ApiTags("dashboard")
@ApiBearerAuth()
@Controller()
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get("dashboard/summary")
  @ApiOperation({ summary: "Aggregated dashboard summary (totals, counters, services)" })
  getSummary(): Promise<DashboardSummary> {
    return this.dashboard.getSummary();
  }

  @Get("services")
  @ApiOperation({ summary: "Full per-service health for the Service Status page" })
  getServices(): Promise<ServiceHealth[]> {
    return this.dashboard.getServices();
  }
}
