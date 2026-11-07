import { expect, it, vi } from "vitest";
import { generate, type RequestIR } from "../src/index";
const base: RequestIR = {method:"GET",baseUrl:"https://example.com",path:"/health",parameters:[],headers:[],security:[],timeoutMs:1250};
const executable = (source:string) => source.replace(/^import .*;$/gm, "").replace(/export /g, "");
for (const client of ["jquery", "ofetch", "xhr"]) {
  it(`${client} emits executable JavaScript for multipart uploads`, () => {
    const source = generate({language:"javascript",client,request:{...base,method:"POST",body:{mediaType:"multipart/form-data",value:{upload:{__file:true,name:"sample.txt"}}}}});
    expect(()=>new Function(executable(source))).not.toThrow();
    expect(source).not.toContain(": File");
  });
}
it("jQuery passes the configured deadline to ajax", async()=>{
 const ajax=vi.fn().mockResolvedValue("ok");
 const source=executable(generate({language:"javascript",client:"jquery",request:base}));
 // Capture the options without running jQuery's multi-argument promise callbacks.
 ajax.mockReturnValue({then:()=>({catch:()=>undefined})});
 new Function("$",source+"; return sendRequest;")({ajax})();
 expect(ajax).toHaveBeenCalledWith(expect.objectContaining({timeout:1250}));
});
it("ofetch disables the deadline when zero is selected",async()=>{
 const source=executable(generate({language:"javascript",client:"ofetch",request:{...base,timeoutMs:0}}));
 const name=source.match(/async function (\w+)/)![1];
 const ofetch=vi.fn().mockResolvedValue("ok");
 const run=new Function("ofetch",source+`; return ${name};`)(ofetch);
 expect(await run()).toBe("ok");
 expect(ofetch.mock.calls[0][1]).not.toHaveProperty("signal");
});
it("XHR executes and applies the deadline",async()=>{
 const instance:any={open:vi.fn(),setRequestHeader:vi.fn(),status:200,responseText:"ok",send(){this.onload();}};
 const source=executable(generate({language:"javascript",client:"xhr",request:base}));
 const run=new Function("XMLHttpRequest",source+"; return sendRequest;")(function(){return instance;});
 expect(await run()).toBe("ok");expect(instance.timeout).toBe(1250);
 expect(source).toContain("after 1.25 seconds");
});
