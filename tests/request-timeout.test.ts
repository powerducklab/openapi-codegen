import { describe, it, expect } from "vitest";
import { generate, type RequestIR } from "../src/index";
const request: RequestIR = { method:"GET", baseUrl:"http://localhost:43127", path:"/health", parameters:[], headers:[], security:[] };
describe("explicit request deadlines", () => {
  it("preserves fractional seconds for curl", () => {
    const code=generate({language:"shell",client:"curl",request:{...request,timeoutMs:1250}});
    expect(code).toContain("--max-time 1.25");
    expect(code).toContain("--connect-timeout 1.25");
  });
  it("disables curl and axios deadlines explicitly", () => {
    expect(generate({language:"shell",client:"curl",request:{...request,timeoutMs:0}})).toContain("--max-time 0");
    expect(generate({language:"javascript",client:"axios",request:{...request,timeoutMs:0}})).toContain("timeout: 0,");
  });
  it("omits fetch timers for an unlimited request", () => {
    const code=generate({language:"javascript",client:"fetch",request:{...request,timeoutMs:0}});
    expect(code).not.toContain("globalThis.setTimeout(");
    expect(code).toContain("const timeoutId = undefined;");
  });
  it("honors ten seconds in browser clients", () => {
    for(const client of ["axios","fetch","jquery","ofetch","xhr"]) {
      const code=generate({language:"javascript",client,request:{...request,timeoutMs:10000}});
      expect(code).toContain("10000");expect(code).not.toContain("30_000");
    }
  });
  it("rejects invalid deadlines", () => {
    for(const timeoutMs of [-1,NaN,Infinity,0.5]) expect(()=>generate({language:"shell",client:"curl",request:{...request,timeoutMs}})).toThrow(/timeoutMs/);
  });
});
