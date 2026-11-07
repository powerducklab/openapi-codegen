import {expect,it} from 'vitest';
import {execFileSync} from 'node:child_process';
import {generate,type RequestIR} from '../src/index';
const request:RequestIR={method:'GET',baseUrl:'https://example.com',path:'/health',parameters:[],headers:[],security:[]};
for(const client of ['requests','http-client','aiohttp','httpx-sync','httpx-async']) {
 for(const timeoutMs of [0,1250,10000])it(`${client} emits a valid Python deadline for ${timeoutMs}ms`,()=>{
  const code=generate({language:'python',client,request:{...request,timeoutMs}});
  execFileSync('python3',['-c','import ast,sys; ast.parse(sys.stdin.read())'],{input:code});
  const value=timeoutMs===0?'None':String(timeoutMs/1000);
  expect(code).toContain(client.startsWith('httpx')?`httpx.Timeout(${value})`:client==='aiohttp'?`ClientTimeout(total=${value})`:`timeout=${value},`);
 });
}
for(const timeoutMs of [0,1250])it(`requests executes with the selected ${timeoutMs}ms deadline`,()=>{
 const code=generate({language:'python',client:'requests',request:{...request,timeoutMs}});
 const harness=`import sys,types,json
module=types.ModuleType('requests')
class Response:
 text='ok'
 status_code=200
 def close(self): pass
class Session:
 def __enter__(self): return self
 def __exit__(self,*args): pass
 def request(self,**kwargs):
  assert kwargs['timeout'] == ${timeoutMs===0?'None':timeoutMs/1000}
  return Response()
module.Session=Session
module.RequestException=Exception
sys.modules['requests']=module
exec(compile(sys.stdin.read(),'<generated>','exec'),{'__name__':'__main__'})`;
 expect(execFileSync('python3',['-c',harness],{input:code,encoding:'utf8'}).trim()).toBe('ok');
});
