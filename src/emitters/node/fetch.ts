import { nodeModule } from "./adapt";
import { emit as emitBrowserFetch } from "../javascript/fetch";
import type { RequestIR } from "../../types";
export function emit(request: RequestIR): string {
  return nodeModule(emitBrowserFetch(request));
}
