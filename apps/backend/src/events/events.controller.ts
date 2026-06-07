import { EventsListResponse, IncidentEvent, Role } from "@incident/shared";
import { Body, Controller, Get, Param, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Roles } from "../auth/roles.decorator";
import { EventsQueryDto, UpdateStatusDto } from "./events.dto";
import { EventsService } from "./events.service";

@ApiTags("events")
@ApiBearerAuth()
@Controller("events")
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  @ApiOperation({ summary: "List events with filters, search, pagination and sort" })
  @ApiOkResponse({ description: "Filtered, paginated event list" })
  getEvents(@Query() query: EventsQueryDto): Promise<EventsListResponse> {
    return this.events.getEvents(query);
  }

  @Get(":eventId")
  @ApiOperation({ summary: "Get a single event by id" })
  getEvent(@Param("eventId") eventId: string): Promise<IncidentEvent> {
    return this.events.getEvent(eventId);
  }

  @Put(":eventId/status")
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: "Update an event's status (ADMIN only)" })
  updateStatus(
    @Param("eventId") eventId: string,
    @Body() body: UpdateStatusDto,
  ): Promise<IncidentEvent> {
    return this.events.updateStatus(eventId, body.status);
  }
}
