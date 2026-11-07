import { expect, it } from 'vitest';
import { generate, type RequestIR } from '../src/index';
const request: RequestIR = { method: 'GET', baseUrl: 'http://127.0.0.1', path: '/health', parameters: [], headers: [], security: [] };
for (const client of ['httpclient', 'restsharp']) {
  for (const timeoutMs of [0, 1250, 10000]) {
    it(`${client} honors ${timeoutMs}ms including disabled deadlines`, () => {
      const code = generate({ language: 'csharp', client, request: { ...request, timeoutMs } });
      const duration = timeoutMs === 0 ? 'Timeout.InfiniteTimeSpan' : `TimeSpan.FromMilliseconds(${timeoutMs})`;
      expect(code).toContain(`Timeout = ${duration}`);
      expect(code).toContain(`new CancellationTokenSource(${duration})`);
      expect(code).not.toContain('MaxTimeout');
      expect(code).not.toContain('new Method(');
    });
  }
  it(`${client} rejects deadlines outside its supported range`, () => {
    expect(() => generate({ language: 'csharp', client, request: { ...request, timeoutMs: 2147483648 } })).toThrow('2147483647');
  });
}
for (const method of ['GET', 'POST', 'PUT', 'DELETE', 'HEAD', 'OPTIONS', 'PATCH', 'MERGE', 'COPY', 'SEARCH']) {
  it(`RestSharp generates the ${method} enum member`, () => {
    expect(generate({ language: 'csharp', client: 'restsharp', request: { ...request, method } }))
      .toContain(`method: Method.${method[0]}${method.slice(1).toLowerCase()}`);
  });
}
it('RestSharp rejects methods its enum cannot represent', () => {
  expect(() => generate({ language: 'csharp', client: 'restsharp', request: { ...request, method: 'PROPFIND' } })).toThrow('use HttpClient');
});
it('RestSharp file upload uses its stream overload with an explicit filename', () => {
  const code = generate({ language: 'csharp', client: 'restsharp', request: { ...request, method: 'POST', body: { mediaType: 'multipart/form-data', value: { upload: { __file: true, path: '/tmp/input.txt', name: 'custom.txt', contentType: 'text/plain' } } } } });
  expect(code).toContain('() => System.IO.File.OpenRead(@"/tmp/input.txt")');
  expect(code).toContain('@"custom.txt",\n            (ContentType)@"text/plain"');
});

for (const mediaType of ['application/json', 'application/x-www-form-urlencoded', 'text/plain']) {
  it(`RestSharp uses a valid ContentType conversion for ${mediaType}`, () => {
    const code = generate({ language: 'csharp', client: 'restsharp', request: { ...request, method: 'POST', body: { mediaType, value: 'hello' } } });
    expect(code).toContain(`(ContentType)@"${mediaType}"`);
    expect(code).not.toContain('ContentType.FromMediaType');
  });
}

it('RestSharp distinguishes transport failure from an HTTP error', () => {
  const code = generate({ language: 'csharp', client: 'restsharp', request });
  expect(code).toContain('response.ResponseStatus != ResponseStatus.Completed');
  expect(code).toContain('response.ErrorMessage ?? "No response received"');
});

it('HttpClient multipart resources stay within their valid scope', () => {
  const code = generate({ language: 'csharp', client: 'httpclient', request: { ...request, method: 'POST', body: { mediaType: 'multipart/form-data', value: { upload: { __file: true, path: '/tmp/input.txt' } } } } });
  expect(code).toContain('using var multipart = new MultipartFormDataContent();');
  expect(code).toContain('using var fileStream0 = File.OpenRead');
  expect(code).not.toContain('multipart.Dispose();');
});
