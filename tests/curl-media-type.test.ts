import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { expect, it } from 'vitest';
import { generate } from '../src/index';
import type { RequestIR } from '../src/types';

const run = promisify(execFile);
it('cURL sends the documented JSON content type and preserves Unicode bytes', async () => {
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => res.end(JSON.stringify({type:req.headers['content-type'], body:JSON.parse(Buffer.concat(chunks).toString())})));
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const address = server.address() as {port:number};
    const request: RequestIR = {method:'POST',baseUrl:`http://127.0.0.1:${address.port}`,path:'/echo',parameters:[],headers:[],security:[],body:{mediaType:'application/json',value:{message:'中文'}}};
    const code = generate({language:'shell',client:'curl',request});
    const {stdout} = await run('/bin/sh', ['-c', code]);
    expect(JSON.parse(stdout)).toEqual({type:'application/json',body:{message:'中文'}});
    const explicit = generate({language:'shell',client:'curl',request:{...request,headers:[{name:'content-type',in:'header',value:'application/vnd.api+json'}]}});
    expect(explicit).not.toContain('Content-Type: application/json');
    expect(explicit).toContain('content-type: application/vnd.api+json');
    const multipart = generate({language:'shell',client:'curl',request:{...request,body:{mediaType:'multipart/form-data',value:{message:'中文'}}}});
    expect(multipart).not.toContain('--header');
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
