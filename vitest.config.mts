import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    include: ["src/**/*.spec.ts"],
    // 테스트가 git 으로 임시 저장소를 만들고 받는다. Windows 에서는 프로세스를 띄우는 데 시간이 걸린다.
    testTimeout: 60_000,
  },
});
