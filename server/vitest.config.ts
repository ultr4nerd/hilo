import { defineConfig } from "vitest/config";

// Integration tests start their own Valkey (test/valkey-setup.ts) unless VALKEY_TEST_URL is set.
// Named *.itest.ts so the root `pnpm test` never picks them up.
export default defineConfig({
  test: { include: ["test/**/*.itest.ts"], fileParallelism: false, globalSetup: ["test/valkey-setup.ts"] },
});
