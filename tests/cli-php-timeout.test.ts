import { expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generate, type RequestIR } from '../src/index';
const request: RequestIR = { method: 'GET', baseUrl: 'http://127.0.0.1', path: '/health', parameters: [], headers: [], security: [] };
for (const timeoutMs of [0, 1250, 10000]) {
 for (const client of ['curl', 'guzzle', 'laravel-http']) {
  it(`PHP ${client} preserves ${timeoutMs}ms`, () => {
   const code = generate({ language: 'php', client, request: { ...request, timeoutMs } });
   if(client === 'curl') expect(code).toContain(`CURLOPT_TIMEOUT_MS => ${timeoutMs},`);
   else if(client === 'guzzle') expect(code).toContain(`'timeout' => ${timeoutMs / 1000},`);
   else expect(code).toContain(`->timeout(${timeoutMs / 1000})`);
  });
 }
 for(const client of ['httpie', 'wget']) {
  it(`Shell ${client} keeps ${timeoutMs}ms and valid shell syntax`, () => {
   const code = generate({ language: 'shell', client, request: { ...request, timeoutMs } });
   expect(code).toContain(`--timeout=${timeoutMs / 1000}`);
   execFileSync('bash', ['-n'], { input: code });
  });
 }
 it(`C libcurl compiles with ${timeoutMs}ms`, () => {
  const code = generate({ language: 'c', client: 'libcurl', request: { ...request, timeoutMs } });
  expect(code).toContain(`CURLOPT_TIMEOUT_MS, ${timeoutMs}L`);
  const dir=mkdtempSync(join(tmpdir(),'powerduck-c-timeout-'));
  try { writeFileSync(join(dir,'request.c'),code); execFileSync('cc',[join(dir,'request.c'),'-lcurl','-o',join(dir,'request')],{timeout:30000}); }
  finally {rmSync(dir,{recursive:true,force:true});}
 });
}
