import { expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { generate, type RequestIR } from '../src/index';
const request: RequestIR = { method: 'GET', baseUrl: 'http://127.0.0.1', path: '/health', parameters: [], headers: [], security: [] };
for (const client of ['axios', 'fetch', 'ofetch', 'undici']) {
  for (const timeoutMs of [0, 1250, 10000]) {
    it(`Node ${client} emits runnable JavaScript for ${timeoutMs}ms`, () => {
      const code = generate({ language: 'node', client, request: { ...request, timeoutMs } });
      execFileSync(process.execPath, ['--input-type=module', '--check'], { input: code });
      expect(code).toContain('Requires Node.js');
      expect(code).not.toContain('Requires a modern browser');
      if (client === 'undici') {
        expect(code).not.toContain('Promise<void>');
        expect(code).not.toContain('error: unknown');
        if (timeoutMs === 0) expect(code).not.toContain('AbortSignal.timeout(');
        else expect(code).toContain(`AbortSignal.timeout(${timeoutMs})`);
      }
      if (client === 'fetch') expect(code).not.toContain('from "node-fetch"');
    });
  }
}
