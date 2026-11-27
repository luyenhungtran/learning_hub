/**
 * Source for the classic Web Worker that hosts Pyodide.
 *
 * A classic worker created from a Blob lets us use `importScripts()` against a
 * CDN without depending on Vite's worker bundling mode. The main thread owns
 * the timeout: Pyodide cannot be interrupted safely mid-execution, so a timeout
 * terminates this worker and a fresh one is created for the next run.
 */
export function buildWorkerSource(indexURL: string): string {
  const inputPatch = [
    'import builtins as __lh_builtins',
    'import sys as __lh_sys',
    '',
    'def __lh_input(prompt=""):',
    '    global __learnhub_input_cursor',
    '    if prompt:',
    '        # Batched stdout flushes per line, so end the prompt with a newline.',
    '        __lh_sys.stdout.write(str(prompt) + "\\n")',
    '        __lh_sys.stdout.flush()',
    '    lines = __learnhub_input_lines',
    '    cursor = __learnhub_input_cursor',
    '    if cursor >= len(lines):',
    '        raise EOFError("Chương trình cần thêm dữ liệu nhập (stdin). Hãy nhập mỗi giá trị trên một dòng trong ô STDIN.")',
    '    value = lines[cursor]',
    '    __learnhub_input_cursor = cursor + 1',
    '    return value',
    '',
    '__lh_builtins.input = __lh_input',
  ].join('\n');

  return `
const INDEX_URL = ${JSON.stringify(indexURL)};
let pyodide = null;
let loadingPromise = null;

function post(message) {
  self.postMessage(message);
}

async function ensurePyodide() {
  if (pyodide) return pyodide;
  if (!loadingPromise) {
    loadingPromise = (async () => {
      post({ type: 'status', status: 'loading' });
      importScripts(INDEX_URL + 'pyodide.js');
      const instance = await self.loadPyodide({ indexURL: INDEX_URL });
      instance.setStdout({ batched: (text) => { if (text) post({ type: 'stdout', text }); } });
      instance.setStderr({ batched: (text) => { if (text) post({ type: 'stderr', text }); } });
      pyodide = instance;
      return instance;
    })().catch((error) => {
      loadingPromise = null;
      throw error;
    });
  }
  return loadingPromise;
}

const INPUT_PATCH = ${JSON.stringify(inputPatch)};

self.onmessage = async (event) => {
  const data = event.data || {};
  if (data.type !== 'run') return;
  const id = data.id;
  const code = data.code;
  const started = performance.now();
  try {
    const py = await ensurePyodide();
    const rawLines = String(data.stdin || '').replace(/\\r\\n/g, '\\n').split('\\n');
    if (rawLines.length > 1 && rawLines[rawLines.length - 1] === '') rawLines.pop();
    py.globals.set('__learnhub_input_lines', py.toPy(rawLines));
    py.globals.set('__learnhub_input_cursor', 0);
    py.runPython(INPUT_PATCH);

    post({ type: 'status', status: 'packages' });
    try {
      await py.loadPackagesFromImports(code);
    } catch (packageError) {
      // The run below will surface the real ImportError with a traceback.
    }

    post({ type: 'status', status: 'running' });
    await py.runPythonAsync(code);
    post({ type: 'done', id: id, ok: true, durationMs: performance.now() - started });
  } catch (error) {
    const message = error && error.message ? String(error.message) : String(error);
    post({ type: 'error', id: id, message: message });
    post({ type: 'done', id: id, ok: false, durationMs: performance.now() - started });
  }
};
`;
}
