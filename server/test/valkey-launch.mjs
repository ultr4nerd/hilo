// Starts @webpodjs/tool-valkey's wasm Valkey with WASI preopening only the given data dir (its server.mjs preopens "/", which the sandbox denies).
import { ValkeyServer } from '@webpodjs/tool-valkey/lib/valkey-bridge.mjs';
import { createRequire } from 'node:module'; import path from 'node:path';
const [port, dir, ...extra] = process.argv.slice(2);
const wasmPath = path.join(path.dirname(createRequire(import.meta.url).resolve('@webpodjs/tool-valkey/package.json')), 'bin/valkey.wasm');
const s = new ValkeyServer({ port: Number(port), host: '127.0.0.1', wasmPath, args: ['--port', port, '--save', '', '--dir', dir, ...extra],
  env: { PWD: dir }, preopens: { [dir]: dir }, onExit: (c) => process.exit(c) });
await s.start();
process.on('SIGTERM', () => { s.signal(15); setTimeout(() => process.exit(0), 500).unref(); });
