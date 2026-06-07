import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from "@nestjs/common";
import { ZodError } from "zod";

interface JsonResponse {
  status(code: number): { json(body: unknown): void };
}

/** Maps zod validation failures to a `400` with the issue list. */
@Catch(ZodError)
export class ZodExceptionFilter implements ExceptionFilter {
  catch(exception: ZodError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<JsonResponse>();
    response.status(HttpStatus.BAD_REQUEST).json({
      statusCode: HttpStatus.BAD_REQUEST,
      error: "Bad Request",
      message: exception.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; "),
      details: exception.issues,
    });
  }
}
