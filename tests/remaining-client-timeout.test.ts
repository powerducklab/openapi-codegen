import { expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { generate, type RequestIR } from '../src/index';
const request: RequestIR = { method: 'GET', baseUrl: 'http://127.0.0.1', path: '/health', parameters: [], headers: [], security: [] };
const targets = [['fsharp','httpclient'],['kotlin','okhttp'],['clojure','clj-http'],['ruby','net-http'],['rust','reqwest'],['r','httr2'],['dart','http'],['ocaml','cohttp']] as const;
for(const [language,client] of targets) for(const timeoutMs of [0,1250,10000]) {
 it(`${language} ${client} respects ${timeoutMs}ms`, () => {
  const code=generate({language,client,request:{...request,timeoutMs}});
  if(language==='fsharp') expect(code).toContain(timeoutMs===0?'System.Threading.Timeout.InfiniteTimeSpan':`TimeSpan.FromMilliseconds(${timeoutMs}.0)`);
  if(language==='kotlin') expect(code).toContain(`.callTimeout(Duration.ofMillis(${timeoutMs}L))`);
  if(language==='clojure') expect(code).toContain(`:socket-timeout ${timeoutMs}`);
  if(language==='ruby') {
   expect(code).toContain(`http.read_timeout = ${timeoutMs===0?'nil':timeoutMs/1000}`);
   execFileSync('ruby',['-c'],{input:code});
  }
  if(language==='rust') expect(code).toContain(`.timeout(${timeoutMs===0?'None':`Duration::from_millis(${timeoutMs})`})`);
  if(language==='r') {
   if(timeoutMs===0) expect(code).not.toContain('req_timeout(');
   else expect(code).toContain(`req_timeout(${timeoutMs/1000})`);
  }
  if(language==='dart') {
   expect(code).toContain('client.send(request).then(http.Response.fromStream)');
   if(timeoutMs===0)expect(code).not.toContain('.timeout(');
   else expect(code).toContain(`responseFuture.timeout(const Duration(milliseconds: ${timeoutMs}))`);
  }
  if(language==='ocaml') {
   expect(code).toContain('let run_request () =');
   if(timeoutMs===0)expect(code).not.toContain('Lwt_unix.with_timeout');
   else expect(code).toContain(`Lwt_unix.with_timeout ${timeoutMs/1000}${timeoutMs%1000===0?'.0':''} run_request`);
   expect(code).toContain('>>= fun () -> exit 1');
  }
 });
}

it('F# avoids reserved exception identifiers and uses deterministic multipart disposal', () => {
 const code=generate({language:'fsharp',client:'httpclient',request:{...request,method:'POST',body:{mediaType:'multipart/form-data',value:{upload:{__file:true,path:'/tmp/file.txt'}}}}});
 expect(code).toContain('with ex ->');
 expect(code).toContain('use fileStream0 = File.OpenRead');
 expect(code).not.toContain('finally');
});
