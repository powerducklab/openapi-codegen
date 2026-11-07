import { expect, it, vi } from "vitest";
import { generate, type RequestIR } from "../src/index";
const base: RequestIR={method:"GET",baseUrl:"https://example.com",path:"/health",parameters:[],headers:[],security:[],timeoutMs:1250};
it("executes generated Fetch as JavaScript and preserves the deadline", async()=>{
 const source=generate({language:"javascript",client:"fetch",request:base});
 const fetchMock=vi.fn().mockResolvedValue({ok:true,text:async()=>"ok"});
 const timer=vi.fn().mockReturnValue(7);const clear=vi.fn();
 const run=new Function("fetch","globalThis",source.replace("export async function","async function")+"; return sendRequest;")(fetchMock,{setTimeout:timer,clearTimeout:clear});
 expect(await run()).toBe("ok");expect(timer).toHaveBeenCalledWith(expect.any(Function),1250);expect(clear).toHaveBeenCalledWith(7);
 expect(source).toContain("after 1.25 seconds");
});
it("multipart file arguments contain no TypeScript annotations",()=>{
 const source=generate({language:"javascript",client:"fetch",request:{...base,method:"POST",body:{mediaType:"multipart/form-data",value:{upload:{__file:true,name:"sample.txt"}}}}});
 expect(()=>new Function(source.replace("export async function","async function"))).not.toThrow();
 expect(source).not.toContain(": File");
});
