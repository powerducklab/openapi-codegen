import { nodeModule } from "./adapt";
import { emit as emitBrowserAxios } from "../javascript/axios";
import type { RequestIR } from "../../types";
export function emit(request: RequestIR): string {
  return nodeModule(emitBrowserAxios(request));
}
