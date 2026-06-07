import { Injectable } from "@nestjs/common";
import { IncidentEvent, IncidentEventSchema, IncidentStatus, Severity } from "@incident/shared";
import { MESSAGE_TEMPLATES, SERVICES, SOURCES } from "./event-pools";

const EVENT_ID_PREFIX = "EVT-";
const EVENT_ID_START = 10000;

const SEVERITIES = Object.values(Severity);
const STATUSES = Object.values(IncidentStatus);

function pickRandomItemFromList<T>(items: readonly T[]): T {
  const index = Math.floor(Math.random() * items.length);
  return items[index];
}

/**
 * Builds a random, schema-valid `IncidentEvent`. Each event is parsed with
 * `IncidentEventSchema` before being returned so a generator bug fails loudly
 * (this also dogfoods the shared schema).
 */
@Injectable()
export class EventGeneratorService {
  private sequence = EVENT_ID_START;

  generate(): IncidentEvent {
    this.sequence += 1;
    const severity = pickRandomItemFromList(SEVERITIES);

    const candidate: IncidentEvent = {
      eventId: `${EVENT_ID_PREFIX}${this.sequence}`,
      source: pickRandomItemFromList(SOURCES),
      service: pickRandomItemFromList(SERVICES),
      severity,
      message: pickRandomItemFromList(MESSAGE_TEMPLATES[severity]),
      status: pickRandomItemFromList(STATUSES),
      timestamp: new Date().toISOString(),
    };

    return IncidentEventSchema.parse(candidate);
  }
}
