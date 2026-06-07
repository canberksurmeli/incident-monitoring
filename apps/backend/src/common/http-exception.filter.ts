import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { ZodValidationException } from "nestjs-zod";
import { ZodError } from "zod";

interface JsonResponse {
  status(code: number): { json(body: unknown): void };
}

interface ErrorEnvelope {
  statusCode: number;
  error: string;
  message: string;
  details?: unknown;
}

/**
 * Global exception filter producing one consistent error envelope:
 * `{ statusCode, error, message, details? }`. Validation errors (zod) become
 * `400` with the issue list.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<JsonResponse>();
    const envelope = this.toEnvelope(exception);
    if (envelope.statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(`Unhandled error: ${envelope.message}`);
    }
    response.status(envelope.statusCode).json(envelope);
  }

  private toEnvelope(exception: unknown): ErrorEnvelope {
    if (exception instanceof ZodValidationException) {
      const zodError = exception.getZodError();
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        error: "Bad Request",
        message: zodError.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
        details: zodError.issues,
      };
    }
    if (exception instanceof ZodError) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        error: "Bad Request",
        message: exception.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .join("; "),
        details: exception.issues,
      };
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      const message =
        typeof res === "string"
          ? res
          : ((res as { message?: string | string[] }).message ?? exception.message);
      return {
        statusCode: status,
        error: HttpStatus[status] ?? "Error",
        message: Array.isArray(message) ? message.join("; ") : message,
      };
    }
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: "Internal Server Error",
      message: (exception as Error)?.message ?? "Unexpected error",
    };
  }
}
