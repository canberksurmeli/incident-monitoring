import { utilities as nestWinstonUtilities } from "nest-winston";
import * as winston from "winston";
import type { AppConfig } from "../config/config.schema";
import { getRequestId } from "./request-context";

/** Injects the active correlation id into every record (see request-context). */
const requestIdFormat = winston.format((info) => {
  const requestId = getRequestId();
  if (requestId) {
    info.requestId = requestId;
  }
  return info;
});

/**
 * winston options for the backend logger: structured JSON in production, a
 * colorized Nest-style format in development. Level comes from `LOG_LEVEL`, and
 * every line carries a `requestId` correlation id.
 */
export function buildWinstonOptions(config: AppConfig): winston.LoggerOptions {
  const isProduction = config.NODE_ENV === "production";
  return {
    level: config.LOG_LEVEL,
    format: winston.format.combine(requestIdFormat(), winston.format.timestamp()),
    transports: [
      new winston.transports.Console({
        format: isProduction
          ? winston.format.combine(winston.format.errors({ stack: true }), winston.format.json())
          : winston.format.combine(
              winston.format.ms(),
              nestWinstonUtilities.format.nestLike("Incident", {
                colors: true,
                prettyPrint: true,
              }),
            ),
      }),
    ],
  };
}
