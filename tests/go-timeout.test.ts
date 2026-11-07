import { expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generate, type RequestIR } from '../src/index';
const request: RequestIR = { method: 'GET', baseUrl: 'http://127.0.0.1', path: '/health', parameters: [], headers: [], security: [] };
for (const timeoutMs of [0, 1250, 10000]) {
  it(`Go compiles with the configured ${timeoutMs}ms deadline`, () => {
    const code = generate({ language: 'go', client: 'new-request', request: { ...request, timeoutMs } });
    expect(code).toContain(`Timeout: ${timeoutMs} * time.Millisecond`);
    if (timeoutMs === 0) {
      expect(code).toContain('context.WithCancel(context.Background())');
      expect(code).not.toContain('context.WithTimeout(');
    } else {
      expect(code).toContain(`    ${timeoutMs} * time.Millisecond,`);
      expect(code).toContain('context.WithTimeout(');
    }
    const dir = mkdtempSync(join(tmpdir(), 'powerduck-go-timeout-'));
    try {
      writeFileSync(join(dir, 'main.go'), code);
      execFileSync('go', ['build', '-o', join(dir, 'request'), join(dir, 'main.go')], { timeout: 60000 });
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 65000);
}
