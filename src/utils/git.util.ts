import { execFileSync } from "node:child_process";

/** git 이 0 이 아닌 코드로 끝났을 때 던진다. status 는 종료 코드, message 는 git 이 stderr 에 적은 글이다. */
export class GitError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
  }
}

/**
 * git 을 실행하고 stdout 을 돌려준다. 네트워크 접근(받기 · 태그 목록)을 HTTP 호출이 아니라 git 으로 하는 까닭:
 *  - Prism VM 은 밖으로 나갈 때 프록시를 거친다. git 은 그 환경변수를 스스로 읽는다.
 *  - GitHub REST API 의 인증 없는 호출 한도(IP 마다 시간당 60회)를 쓰지 않는다. VM 들은 같은 IP 로 나간다.
 */
export function git(args: string[], cwd?: string): string {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (error) {
    throw toGitError(error);
  }
}

function toGitError(error: unknown): GitError {
  if (!(error instanceof Error)) {
    return new GitError(String(error), null);
  }
  if ("code" in error && error.code === "ENOENT") {
    return new GitError("git is required but was not found on PATH.", null);
  }
  const status =
    "status" in error && typeof error.status === "number" ? error.status : null;
  const stderr =
    "stderr" in error && typeof error.stderr === "string"
      ? error.stderr.trim()
      : "";
  return new GitError(stderr || error.message, status);
}
