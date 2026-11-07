import { expect, it } from 'vitest';
import { generate, type RequestIR } from '../src/index';
const request: RequestIR = { method:'GET', baseUrl:'http://127.0.0.1', path:'/slow', parameters:[], headers:[], security:[] };
for (const client of ['invoke-restmethod','invoke-webrequest']) {
 for (const timeoutMs of [0, 1250, 10000]) it(`${client} applies ${timeoutMs}ms with explicit rounding`,()=>{
  const code=generate({language:'powershell',client,request:{...request,timeoutMs}});
  expect(code).toContain(`ConnectionTimeoutSeconds = ${Math.ceil(timeoutMs/1000)}`);
  expect(code).toContain(`OperationTimeoutSeconds = ${Math.ceil(timeoutMs/1000)}`);
  expect(code).toContain('not total transfer time');
  expect(code).not.toContain('TimeoutSec = 30');
 });
 it(`${client} rejects overflowing timeout`,()=>{
  expect(()=>generate({language:'powershell',client,request:{...request,timeoutMs:2147483648000}})).toThrow(/Int32/);
 });
}
