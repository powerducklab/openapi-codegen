import type { RequestIR } from "../types";

/** Milliseconds; zero explicitly disables the request deadline. */
export function requestTimeoutMs(request: RequestIR): number {
  const value = request.timeoutMs ?? 30_000;
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError("timeoutMs must be a non-negative safe integer");
  }
  return value;
}
