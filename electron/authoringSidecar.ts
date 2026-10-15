import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import path from "node:path";
import readline from "node:readline";

const PROTOCOL_VERSION = 1;
const REQUEST_TIMEOUT_MS = 30_000;

export class AuthoringServiceError extends Error {
  constructor(readonly code: string, message: string, readonly details?: unknown) {
    super(`${code}: ${message}`);
  }
}

type PendingRequest = {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  timeout: NodeJS.Timeout;
};

type ServiceResponse = {
  protocol_version: number;
  id: string;
  ok: boolean;
  result?: unknown;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
};

export class AuthoringSidecar {
  private process: ChildProcessWithoutNullStreams | null = null;
  private nextId = 1;
  private pending = new Map<string, PendingRequest>();
  private stderrTail: string[] = [];

  constructor(private readonly repositoryRoot: string, private readonly onDisconnected: (reason: string) => void = () => {}) {}

  private start(): void {
    if (this.process !== null) {
      return;
    }

    const python = process.env.PEEPSHOW_PYTHON || "python";
    this.stderrTail = [];
    const tool = path.join(this.repositoryRoot, "tools", "authoring", "egg_tool.py");
    const child = spawn(python, ["-B", "-u", tool, "service"], {
      cwd: this.repositoryRoot,
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });
    this.process = child;

    const output = readline.createInterface({ input: child.stdout });
    output.on("line", (line) => { if (this.process === child) this.handleLine(line); });
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk: string) => {
      if (this.process !== child) return;
      this.stderrTail.push(chunk.trim());
      this.stderrTail = this.stderrTail.slice(-8);
    });
    child.on("error", (error) => this.disconnect(child, error));
    child.on("exit", (code, signal) => {
      this.disconnect(child,
        new Error(
          `Authoring service exited (${signal ?? code ?? "unknown"}). ${this.stderrTail.join(" ")}`.trim(),
        ),
      );
    });
  }

  private handleLine(line: string): void {
    let response: ServiceResponse;
    try {
      response = JSON.parse(line) as ServiceResponse;
    } catch {
      this.abort(new Error(`Authoring service returned invalid JSON: ${line.slice(0, 160)}`));
      return;
    }
    if (response === null || response.protocol_version !== PROTOCOL_VERSION || typeof response.id !== "string"
      || typeof response.ok !== "boolean") {
      this.abort(new Error("Authoring service returned an invalid protocol response."));
      return;
    }

    const pending = this.pending.get(response.id);
    if (pending === undefined) {
      return;
    }
    clearTimeout(pending.timeout);
    this.pending.delete(response.id);

    if (response.ok) {
      pending.resolve(response.result);
      return;
    }

    const code = response.error?.code ?? "SERVICE_ERROR";
    const message = response.error?.message ?? "Authoring service request failed";
    pending.reject(new AuthoringServiceError(code, message, response.error?.details));
  }

  private failAll(error: Error): void {
    for (const request of this.pending.values()) {
      clearTimeout(request.timeout);
      request.reject(error);
    }
    this.pending.clear();
  }

  async requestResult(operation: string, params: Record<string, unknown>) {
    try { return { ok: true as const, result: await this.request(operation, params) }; }
    catch (error) {
      return { ok: false as const, error: {
        code: error instanceof AuthoringServiceError ? error.code : "BACKEND_ERROR",
        message: error instanceof Error ? error.message : String(error),
        details: error instanceof AuthoringServiceError ? error.details : undefined,
      } };
    }
  }

  request(operation: string, params: Record<string, unknown>): Promise<unknown> {
    if (this.process === null && operation !== "service.hello") {
      return Promise.reject(new Error("BACKEND_DISCONNECTED: Rediscover the backend and reload the saved project."));
    }
    this.start();
    const child = this.process;
    if (child === null) {
      return Promise.reject(new Error("Authoring service did not start"));
    }

    const id = `studio-${this.nextId++}`;
    const message = JSON.stringify({
      protocol_version: PROTOCOL_VERSION,
      id,
      operation,
      params,
    });

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.disconnect(child, new Error(`Authoring service timed out during ${operation}; its outcome is unknown. Reload the saved project before continuing.`));
        child.kill();
      }, REQUEST_TIMEOUT_MS);
      this.pending.set(id, { resolve, reject, timeout });
      child.stdin.write(`${message}\n`, (error) => {
        if (error !== null && error !== undefined) {
          this.disconnect(child, error);
          if (!child.killed) child.kill();
        }
      });
    });
  }

  private disconnect(child: ChildProcessWithoutNullStreams, error: Error): void {
    if (this.process !== child) return;
    this.process = null;
    this.failAll(error);
    this.onDisconnected(error.message);
  }

  stop(): void {
    this.abort(new Error("Authoring service stopped."));
  }

  private abort(error: Error): void {
    const child = this.process;
    if (child !== null) {
      this.disconnect(child, error);
      if (!child.killed) child.kill();
    }
  }
}
