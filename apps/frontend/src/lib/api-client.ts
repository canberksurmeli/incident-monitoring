import type { ZodSchema } from "zod";
import { API_BASE_URL } from "./config";
import { tokenStore } from "./token-store";

/** Dispatched on a 401 so the auth layer can redirect to login. */
export const UNAUTHORIZED_EVENT = "incident:unauthorized";

interface RequestOptions<T> {
  readonly method?: "GET" | "POST" | "PUT";
  readonly body?: unknown;
  readonly schema?: ZodSchema<T>;
  readonly query?: Record<string, string | number | undefined>;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function buildUrl(path: string, query?: RequestOptions<unknown>["query"]): string {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

/**
 * Typed fetch wrapper: attaches the Bearer token, parses responses with the
 * shared zod schemas (type-safe to the boundary), and surfaces a 401 so the
 * app can log the user out.
 */
export async function apiRequest<T>(path: string, options: RequestOptions<T> = {}): Promise<T> {
  const token = tokenStore.getToken();
  const response = await fetch(buildUrl(path, options.query), {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 401) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError(401, "Unauthorized");
  }
  if (!response.ok) {
    const message = await response
      .json()
      .then((data: { message?: string }) => data.message ?? response.statusText)
      .catch(() => response.statusText);
    throw new ApiError(response.status, message);
  }

  const data = (await response.json()) as unknown;
  return options.schema ? options.schema.parse(data) : (data as T);
}
