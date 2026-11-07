import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';
import { generate } from '../src/index';
import type { RequestIR } from '../src/types';

it.each(['javascript', 'node'])('%s Axios emits runnable JavaScript, including multipart parameters', language => {
 const request: RequestIR = {method:'POST',baseUrl:'http://127.0.0.1:43127',path:'/echo',parameters:[],headers:[],security:[],body:{mediaType:'application/json',value:{message:'中文'}}};
 for (const body of [request.body, {mediaType:'multipart/form-data',value:{file:{__file:true,path:'/tmp/example.txt',name:'example.txt',contentType:'text/plain'}}}]) {
  const code = generate({language,client:'axios',request:{...request,body}});
  const checked = spawnSync(process.execPath,['--input-type=module','--check'],{input:code,encoding:'utf8'});
  expect(checked.stderr).toBe('');
  expect(checked.status).toBe(0);
  expect(code).not.toContain('TypeScript');
 }
});
