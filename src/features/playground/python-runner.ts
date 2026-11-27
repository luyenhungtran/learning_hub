import { buildWorkerSource } from './worker-source';

export type PlaygroundStatus =
  | 'idle'
  | 'loading'
  | 'packages'
  | 'running'
  | 'done'
  | 'error'
  | 'timeout';

export interface RunHandlers {
  onStatus: (status: PlaygroundStatus) => void;
  onStdout: (text: string) => void;
  onStderr: (text: string) => void;
  onDone: (result: { ok: boolean; durationMs: number; error?: string }) => void;
}

export const DEFAULT_PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
const LOAD_TIMEOUT_MS = 90_000;

interface WorkerMessage {
  type?: string;
  status?: PlaygroundStatus;
  text?: string;
  message?: string;
  ok?: boolean;
  durationMs?: number;
}

/**
 * Thin main-thread controller around the Pyodide worker.
 *
 * The worker is created lazily on the first Run, reused for later runs, and
 * terminated on timeout/reset. Terminating is the only reliable way to stop
 * Python code that is stuck in a tight loop, and it guarantees the React UI
 * never freezes.
 */
export class PythonRunner {
  private worker: Worker | null = null;
  private objectUrl: string | null = null;
  private handlers: RunHandlers | null = null;
  private executionTimer: number | null = null;
  private loadTimer: number | null = null;
  private runId = 0;

  constructor(
    private readonly indexURL: string = DEFAULT_PYODIDE_URL,
    private readonly executionTimeoutMs: number = 12_000,
  ) {}

  private clearExecutionTimer(): void {
    if (this.executionTimer !== null) {
      window.clearTimeout(this.executionTimer);
      this.executionTimer = null;
    }
  }

  private clearLoadTimer(): void {
    if (this.loadTimer !== null) {
      window.clearTimeout(this.loadTimer);
      this.loadTimer = null;
    }
  }

  private clearTimers(): void {
    this.clearExecutionTimer();
    this.clearLoadTimer();
  }

  private startLoadTimer(): void {
    this.clearLoadTimer();
    this.loadTimer = window.setTimeout(() => {
      this.fail(
        'timeout',
        `Môi trường Python tải quá lâu (quá ${Math.round(LOAD_TIMEOUT_MS / 1000)} giây). Hãy kiểm tra kết nối mạng rồi thử lại.\n`,
      );
    }, LOAD_TIMEOUT_MS);
  }

  private startExecutionTimer(): void {
    this.clearExecutionTimer();
    this.executionTimer = window.setTimeout(() => {
      this.fail(
        'timeout',
        `Đã dừng chương trình sau ${Math.round(this.executionTimeoutMs / 1000)} giây vì chạy quá lâu. Hãy kiểm tra vòng lặp hoặc giảm khối lượng dữ liệu.\n`,
      );
    }, this.executionTimeoutMs);
  }

  private fail(status: PlaygroundStatus, message: string): void {
    const handlers = this.handlers;
    this.handlers = null;
    this.clearTimers();
    this.terminate();
    handlers?.onStatus(status);
    handlers?.onStderr(message);
    handlers?.onDone({ ok: false, durationMs: this.executionTimeoutMs, error: status });
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;

    const blob = new Blob([buildWorkerSource(this.indexURL)], {
      type: 'text/javascript',
    });
    const objectUrl = URL.createObjectURL(blob);
    const worker = new Worker(objectUrl);

    worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
      this.handleMessage(event.data);
    };
    worker.onerror = (event) => {
      const message =
        event.message || 'Không thể khởi động môi trường Python trong trình duyệt.';
      this.fail('error', `${message}\n`);
    };

    this.worker = worker;
    this.objectUrl = objectUrl;
    return worker;
  }

  private handleMessage(data: WorkerMessage): void {
    if (!data || typeof data !== 'object') return;
    switch (data.type) {
      case 'status': {
        const status = data.status ?? 'running';
        this.handlers?.onStatus(status);
        if (status === 'loading' || status === 'packages') {
          this.clearExecutionTimer();
          if (this.loadTimer === null) this.startLoadTimer();
        } else if (status === 'running') {
          this.clearLoadTimer();
          this.startExecutionTimer();
        }
        break;
      }
      case 'stdout':
        this.handlers?.onStdout(String(data.text ?? ''));
        break;
      case 'stderr':
        this.handlers?.onStderr(String(data.text ?? ''));
        break;
      case 'error':
        this.handlers?.onStderr(`${String(data.message ?? 'Lỗi không xác định')}\n`);
        break;
      case 'done': {
        this.clearTimers();
        const handlers = this.handlers;
        this.handlers = null;
        handlers?.onStatus(data.ok ? 'done' : 'error');
        handlers?.onDone({
          ok: Boolean(data.ok),
          durationMs: Number(data.durationMs) || 0,
          error: data.ok ? undefined : 'error',
        });
        break;
      }
      default:
        break;
    }
  }

  run(code: string, stdin: string, handlers: RunHandlers): void {
    const worker = this.ensureWorker();
    this.runId += 1;
    this.handlers = handlers;
    this.clearTimers();
    handlers.onStatus('loading');
    this.startLoadTimer();
    worker.postMessage({ type: 'run', id: this.runId, code, stdin });
  }

  terminate(): void {
    this.clearTimers();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }

  reset(): void {
    this.handlers = null;
    this.terminate();
  }

  dispose(): void {
    this.handlers = null;
    this.terminate();
  }
}
