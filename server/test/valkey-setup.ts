// Starts a private Valkey (WASM build, run by node) for the integration tests unless
// VALKEY_TEST_URL points at one already (e.g. docker compose). Port: ADE's reserved ports
// when running in ADE's sandbox, else 6390. WASI only sees a fresh temp dir.
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const up = (port: number) =>
  new Promise<boolean>((r) => {
    const s = net.connect(port, "127.0.0.1");
    s.on("connect", () => { s.end(); r(true); }).on("error", () => r(false));
  });

let proc: ChildProcess | undefined;
let dir: string | undefined;

export default async function setup() {
  const stop = teardown;
  if (process.env.VALKEY_TEST_URL) return undefined;
  const ports = process.env.ADE_PORTS?.split(",").map(Number) ?? [];
  const port = ports[1] ?? ports[0] ?? 6390;
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "er-valkey-"));
  fs.copyFileSync(fileURLToPath(new URL("../valkey/users.acl", import.meta.url)), path.join(dir, "users.acl"));
  const launcher = fileURLToPath(new URL("./valkey-launch.mjs", import.meta.url));
  proc = spawn(process.execPath, [launcher, String(port), dir, "--aclfile", path.join(dir, "users.acl")], { stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  proc.stdout!.on("data", (d) => (log += d));
  proc.stderr!.on("data", (d) => (log += d));
  for (let i = 0; i < 150 && !(await up(port)); i++) await new Promise((r) => setTimeout(r, 100));
  if (!(await up(port))) { proc.kill("SIGKILL"); throw new Error(`test Valkey did not listen on ${port}:\n${log.slice(-2000)}`); }
  process.env.VALKEY_TEST_URL = `redis://er-central:er-demo-pass@127.0.0.1:${port}/15`;
  return stop;
}

async function teardown() {
  if (proc && proc.exitCode === null) {
    const done = new Promise((r) => proc!.on("exit", r));
    proc.kill("SIGTERM");
    await Promise.race([done, new Promise((r) => setTimeout(r, 3000))]);
    if (proc.exitCode === null) proc.kill("SIGKILL");
  }
  proc?.stdout?.destroy();
  proc?.stderr?.destroy();
  proc?.unref();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
}
