import { expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generate, type RequestIR } from '../src/index';
const request: RequestIR = { method: 'GET', baseUrl: 'http://127.0.0.1', path: '/health', parameters: [], headers: [], security: [] };
for (const client of ['java-net-http', 'asynchttp', 'okhttp', 'unirest']) {
  for (const timeoutMs of [0, 1250, 10000]) {
    it(`${client} respects ${timeoutMs}ms and the client-specific disabled deadline`, () => {
      const code = generate({ language: 'java', client, request: { ...request, timeoutMs } });
      expect(code).not.toContain('Duration.ofSeconds(30)');
      if (client === 'unirest') {
        expect(code).toContain(`.socketTimeout(${timeoutMs})`);
        expect(code).not.toContain('.requestTimeout(');
        expect(code).toContain(timeoutMs === 0 ? 'asStringAsync().get()' : `get(${timeoutMs}L, java.util.concurrent.TimeUnit.MILLISECONDS)`);
        expect(code).toContain('Thread.currentThread().interrupt()');
      } else if (client === 'java-net-http' && timeoutMs === 0) {
        expect(code).not.toContain('.timeout(');
        expect(code).not.toContain('.connectTimeout(');
      } else {
        expect(code).toContain(`Duration.ofMillis(${timeoutMs}L)`);
        if (client === 'asynchttp' && timeoutMs === 0) {
          expect(code).toContain('.setRequestTimeout(Duration.ofMillis(-1))');
          expect(code).toContain('.setReadTimeout(Duration.ofMillis(-1))');
          expect(code).toContain('.get();');
        }
      }
      if (client === 'java-net-http') {
        const dir = mkdtempSync(join(tmpdir(), 'powerduck-java-timeout-'));
        try {
          writeFileSync(join(dir, 'Example.java'), code);
          execFileSync('javac', [join(dir, 'Example.java')], { timeout: 30000 });
        } finally { rmSync(dir, { recursive: true, force: true }); }
      }
    }, 35000);
  }
}
