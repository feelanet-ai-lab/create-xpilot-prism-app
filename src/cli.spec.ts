import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { init } from "./command/init.command";
import { status } from "./command/status.command";
import { update } from "./command/update.command";
import { TEMPLATE_REPOSITORY_ENV } from "./constant/template.constant";
import { latestTagOf } from "./utils/template-version.util";

// 네트워크 없이 본다 — 임시 폴더에 템플릿 레포지토리를 만들어 릴리스 태그를 달고, 그것을 받는 곳으로 삼는다.
const root = mkdtempSync(join(tmpdir(), "xpilot-prism-cli-spec-"));
const remote = join(root, "remote");

function run(directory: string, ...args: string[]): void {
  execFileSync(
    "git",
    [
      "-c",
      "user.name=spec",
      "-c",
      "user.email=spec@example.test",
      "-c",
      "core.autocrlf=false",
      ...args,
    ],
    { cwd: directory, stdio: "pipe" },
  );
}

function write(directory: string, path: string, content: string): void {
  mkdirSync(dirname(join(directory, path)), { recursive: true });
  writeFileSync(join(directory, path), content);
}

function read(directory: string, path: string): string {
  return readFileSync(join(directory, path), "utf8");
}

function release(version: string, files: Record<string, string | null>): void {
  write(
    remote,
    "xpilot-prism.yaml",
    `xpilotPrismAppId: your-app-id-here\nxpilotPrismAppTemplateVersion: ${version}\n`,
  );
  for (const [path, content] of Object.entries(files)) {
    if (content === null) {
      rmSync(join(remote, path));
    } else {
      write(remote, path, content);
    }
  }
  run(remote, "add", "-A");
  run(remote, "commit", "-q", "-m", `Release v${version}`);
  run(remote, "tag", `v${version}`);
}

beforeAll(() => {
  mkdirSync(remote);
  run(remote, "init", "-q");
  release("0.1.0-alpha", {
    "app/untouched.ts": "one\n",
    "app/edited.ts": "line 1\nline 2\nline 3\nline 4\nline 5\n",
    "app/clash.ts": "value = 1\n",
    "app/old/gone.ts": "old\n",
    "pnpm-lock.yaml": "lock 1\n",
    "uv.lock": "lock 1\n",
  });
  release("0.1.0", { "app/untouched.ts": "stable\n" });
  release("0.2.0-beta-16129", {
    "app/untouched.ts": "two\n",
    "app/edited.ts": "line 1\nline 2\nline 3\nline 4\nline 5 from template\n",
    "app/clash.ts": "value = 2\n",
    "app/old/gone.ts": null,
    "app/new.ts": "new\n",
    "pnpm-lock.yaml": "lock 2\n",
    "uv.lock": "lock 2\n",
  });
  process.env[TEMPLATE_REPOSITORY_ENV] = pathToFileURL(remote).href;
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

it("채널마다 가장 높은 버전의 태그를 고른다", () => {
  const tags = [
    "v0.11.0-alpha",
    "v0.9.0-beta-20000",
    "v0.10.0-beta-9999",
    "v0.10.0-beta-16129",
    "v0.10.0-beta",
    "v0.2.0",
    "latest",
  ];

  expect(latestTagOf(tags, "beta")).toBe("v0.10.0-beta-16129");
  expect(latestTagOf(tags, "stable")).toBe("v0.2.0");
  expect(latestTagOf(["v0.1.0"], "beta")).toBeUndefined();
});

it("init 은 채널의 최신 릴리스를 넣고, 이미 템플릿이 있는 폴더는 거절한다", () => {
  const work = join(root, "init");

  init(work, "stable");

  expect(read(work, "app/untouched.ts")).toBe("stable\n");
  expect(read(work, "xpilot-prism.yaml")).toContain(
    "xpilotPrismAppTemplateVersion: 0.1.0\n",
  );
  expect(existsSync(join(work, ".git"))).toBe(false);
  expect(() => init(work, "stable")).toThrow(/already has the template/);
});

it("update 는 템플릿의 변경만 적용하고 직접 고친 내용은 남긴다", () => {
  const work = join(root, "update");
  mkdirSync(work);
  run(work, "init", "-q");
  // 0.1.0-alpha 를 받은 레포지토리 — 그 뒤 사용자가 파일을 고쳤다.
  run(work, "pull", "-q", pathToFileURL(remote).href, "refs/tags/v0.1.0-alpha");
  write(
    work,
    "xpilot-prism.yaml",
    "xpilotPrismAppId: app-1\nxpilotPrismAppTemplateVersion: 0.1.0-alpha\n",
  );
  write(
    work,
    "app/edited.ts",
    "line 1 by me\nline 2\nline 3\nline 4\nline 5\n",
  );
  write(work, "app/clash.ts", "value = 3\n");
  write(work, "app/mine.ts", "mine\n");
  write(work, "pnpm-lock.yaml", "lock mine\n");
  write(work, "uv.lock", "lock mine\n");
  run(work, "add", "-A");
  run(work, "commit", "-q", "-m", "my changes");

  expect(status(work, undefined)).toBe(
    "Current version: 0.1.0-alpha\nLatest version:  0.2.0-beta-16129 (beta channel)\nA different release is available. Run `update` to apply it.",
  );
  expect(status(work, "stable")).toContain("0.1.0 (stable channel)");

  const result = update(work, undefined);

  // 없어진 alpha 는 beta 로 이어져 0.2.0-beta-16129 로 간다 — stable 의 0.1.0 이 아니다.
  expect(read(work, "xpilot-prism.yaml")).toBe(
    "xpilotPrismAppId: app-1\nxpilotPrismAppTemplateVersion: 0.2.0-beta-16129\n",
  );
  expect(read(work, "app/untouched.ts")).toBe("two\n");
  expect(read(work, "app/new.ts")).toBe("new\n");
  // 파일이 없어져 비게 된 폴더도 함께 지운다.
  expect(existsSync(join(work, "app/old"))).toBe(false);
  expect(read(work, "app/mine.ts")).toBe("mine\n");
  expect(read(work, "app/edited.ts")).toBe(
    "line 1 by me\nline 2\nline 3\nline 4\nline 5 from template\n",
  );
  expect(read(work, "app/clash.ts")).toContain("<<<<<<< yours\nvalue = 3\n");
  expect(read(work, "app/clash.ts")).toContain(
    "value = 2\n>>>>>>> template (new)",
  );
  expect(read(work, "pnpm-lock.yaml")).toBe("lock mine\n");
  expect(read(work, "uv.lock")).toBe("lock mine\n");
  expect(result.hasConflict).toBe(true);
  expect(result.message).toContain("CONFLICT");

  // 커밋하지 않은 변경이 있어도 버전은 볼 수 있다.
  expect(status(work, undefined)).toContain("Already up to date.");

  // 커밋하지 않은 변경이 있으면(방금 한 update 의 결과) 다시 돌리지 않는다.
  expect(() => update(work, undefined)).toThrow(/Commit or stash/);

  run(work, "add", "-A");
  run(work, "commit", "-q", "-m", "update");
  expect(update(work, undefined)).toEqual({
    message: "Already up to date (0.2.0-beta-16129).",
    hasConflict: false,
  });
});
