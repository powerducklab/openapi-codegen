/** Shared web-compatible emitters run directly on modern Node's Web APIs. */
export function nodeModule(code: string): string {
  return code
    .replace(/^\/\/ Requires a modern browser[^\n]*$/m, '// Requires Node.js 22+. Save as an .mjs module and import the exported function to send the request.')
    .replace('Axios/browser header handling', 'Axios header handling')
    .replace('according to the browser header model', 'according to the Fetch header model')
    .replace(/^\/\/ (?:Browser code cannot read local filesystem paths;|Multipart files must be supplied as)[^\n]*$/m,
      '// Supply multipart File arguments with new File([await readFile(path)], name); import readFile from node:fs/promises.');
}
