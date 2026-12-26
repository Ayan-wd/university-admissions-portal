import { useEffect, useState } from "react";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string[]> = {},
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(body),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (response.status === 401 && !path.endsWith("/login"))
    window.location.replace(
      window.location.pathname.startsWith("/admin/")
        ? "/admin/login?expired=1"
        : "/agent/login?expired=1",
    );
  if (!response.ok || !data)
    throw new ApiError(
      data?.message ?? "The portal is unavailable. Please try again.",
      response.status,
      data?.fieldErrors,
    );
  return data;
}
export function failure(error: unknown) {
  return error instanceof ApiError
    ? error
    : new ApiError("Unable to connect. Please try again.", 0);
}
export function useResource<T>(path: string): { data?: T; error?: ApiError } {
  const [result, setResult] = useState<{
    path: string;
    data?: T;
    error?: ApiError;
  }>();
  useEffect(() => {
    if (!path) return;
    let active = true;
    api<T>(path).then(
      (data) => {
        if (active) setResult({ path, data });
      },
      (error) => {
        if (active) setResult({ path, error: failure(error) });
      },
    );
    return () => {
      active = false;
    };
  }, [path]);
  return result?.path === path ? result : {};
}
