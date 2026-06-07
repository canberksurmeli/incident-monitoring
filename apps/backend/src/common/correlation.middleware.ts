import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { Injectable, Logger, type NestMiddleware } from "@nestjs/common";
import { runWithRequestId } from "../observability/request-context";

const REQUEST_ID_HEADER = "x-request-id";
const IGNORED_PATHS = new Set(["/api/health", "/metrics"]);

type NextFn = () => void;
// Express augments the request with the full original URL (before route mounting).
type Request = IncomingMessage & { originalUrl?: string };

/**
 * Binds a correlation id (`requestId`) to every HTTP request: reads or generates
 * `x-request-id`, echoes it on the response, runs the request inside the
 * AsyncLocalStorage context (so all logs carry it), and emits one access log on
 * completion. Health/metrics probes are skipped to keep logs quiet.
 */
@Injectable()
export class CorrelationMiddleware implements NestMiddleware {
  private readonly logger = new Logger("HTTP");

  use(req: Request, res: ServerResponse, next: NextFn): void {
    const header = req.headers[REQUEST_ID_HEADER];
    const requestId = (Array.isArray(header) ? header[0] : header) ?? randomUUID();
    res.setHeader(REQUEST_ID_HEADER, requestId);

    const startedAt = Date.now();
    const method = req.method;
    const url = req.originalUrl ?? req.url;

    res.on("finish", () => {
      if (url && IGNORED_PATHS.has(url)) {
        return;
      }
      // Re-enter the context so the winston format attaches the same requestId.
      runWithRequestId(requestId, () =>
        this.logger.log(`${method} ${url} ${res.statusCode} ${Date.now() - startedAt}ms`),
      );
    });

    runWithRequestId(requestId, () => next());
  }
}
