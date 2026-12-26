import { API } from "./env";
import { accessToken } from "./session";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}


async function request<T>(path: string, method: string, body?: unknown): Promise<T> {
  const token = accessToken();
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    let message = "Không thực hiện được. Hãy thử lại.";
    let code = "http_error";
    try {
      const parsed = (await res.json()) as { error?: { code?: string; message?: string } };
      code = parsed.error?.code ?? code;
      message = parsed.error?.message ?? message;
    } catch {
      // The API sometimes returns a non-JSON body.
    }
    throw new ApiError(res.status, code, message);
  }
  return (await res.json()) as T;
}

export function apiGet<T>(path: string) {
  return request<T>(path, "GET");
}

export function apiSend<T>(path: string, method: "POST" | "PATCH" | "PUT" | "DELETE", body?: unknown) {
  return request<T>(path, method, body);
}
