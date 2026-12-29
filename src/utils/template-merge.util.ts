import { isUtf8 } from "node:buffer";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { LOCK_FILE_NAMES, MANIFEST_FILE } from "../constant/template.constant";
import { TemplateMergeReport } from "../types/template.type";
import { GitError, git } from "./git.util";
import { listFiles } from "./template-release.util";

/**
 * 템플릿의 두 버전(base → next) 사이에 바뀐 것을 작업 폴더(work)에 적용한다. 파일마다 3방향으로 본다:
 *  - 템플릿에서 바뀌지 않은 파일은 건드리지 않는다. 작업 폴더에만 있는 파일도 건드리지 않는다.
 *  - 작업 폴더에서 고치지 않은 파일은 새 템플릿의 것으로 바꾼다(없어졌으면 지운다).
 *  - 양쪽에서 바뀐 글 파일은 git merge-file 로 합친다. 겹친 곳은 충돌 표시로 남긴다.
 * 표식 파일은 여기서 다루지 않는다 — 버전 줄만 따로 바꾼다(manifest.util.ts).
 */
export function mergeTemplate(
  base: string,
  next: string,
  work: string,
): TemplateMergeReport {
  const report: TemplateMergeReport = {
    added: [],
    updated: [],
    merged: [],
    removed: [],
    conflicted: [],
    skipped: [],
  };
  const paths = new Set([...listFiles(base), ...listFiles(next)]);
  paths.delete(MANIFEST_FILE);
  for (const path of [...paths].sort()) {
    mergeFile(path, base, next, work, report);
  }
  return report;
}

function mergeFile(
  path: string,
  base: string,
  next: string,
  work: string,
  report: TemplateMergeReport,
): void {
  const baseBytes = readIfExists(join(base, path));
  const nextBytes = readIfExists(join(next, path));
  const workBytes = readIfExists(join(work, path));
  const isUntouched = same(workBytes, baseBytes);

  if (same(baseBytes, nextBytes) || same(workBytes, nextBytes)) {
    return;
  }
  if (nextBytes === undefined) {
    if (isUntouched) {
      rmSync(join(work, path));
      removeEmptyParents(work, path);
      report.removed.push(path);
    } else {
      report.skipped.push({
        path,
        reason: "removed from the template, but changed here",
      });
    }
    return;
  }
  if (workBytes === undefined && baseBytes !== undefined) {
    report.skipped.push({
      path,
      reason: "changed in the template, but deleted here",
    });
    return;
  }
  if (workBytes === undefined || isUntouched) {
    mkdirSync(dirname(join(work, path)), { recursive: true });
    // copyFile 은 실행 권한도 함께 옮긴다.
    copyFileSync(join(next, path), join(work, path));
    (workBytes === undefined ? report.added : report.updated).push(path);
    return;
  }
  if (LOCK_FILE_NAMES.includes(basename(path))) {
    report.skipped.push({
      path,
      reason:
        "lock file changed on both sides; reinstall dependencies to regenerate it",
    });
    return;
  }
  if (!isUtf8(workBytes) || !isUtf8(nextBytes)) {
    report.skipped.push({ path, reason: "binary file changed on both sides" });
    return;
  }
  const hasConflict = mergeText(join(work, path), baseBytes, join(next, path));
  (hasConflict ? report.conflicted : report.merged).push(path);
}

/**
 * 작업 폴더의 파일을 그 자리에서 합친다. 충돌이 남았으면 true.
 * base 가 없는 파일(양쪽에서 같은 경로에 새로 만든 파일)은 빈 파일을 base 로 삼는다 — 내용이 다르면 통째로 충돌이 된다.
 */
function mergeText(
  workPath: string,
  baseBytes: Buffer | undefined,
  nextPath: string,
): boolean {
  const scratch = mkdtempSync(join(tmpdir(), "xpilot-prism-merge-"));
  const basePath = join(scratch, "base");
  writeFileSync(basePath, baseBytes ?? "");
  try {
    git([
      "merge-file",
      "-L",
      "yours",
      "-L",
      "template (current)",
      "-L",
      "template (new)",
      workPath,
      basePath,
      nextPath,
    ]);
    return false;
  } catch (error) {
    // merge-file 의 종료 코드는 충돌 수다(최대 127). 그 밖의 코드는 실행 오류다.
    if (
      error instanceof GitError &&
      error.status !== null &&
      error.status > 0 &&
      error.status <= 127
    ) {
      return true;
    }
    throw error;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** 파일을 지워 비게 된 폴더를 작업 폴더 맨 위 전까지 거슬러 올라가며 지운다. git 은 빈 폴더를 담지 않아 남기면 흔적만 된다. */
function removeEmptyParents(work: string, path: string): void {
  let directory = dirname(join(work, path));
  while (directory !== work && readdirSync(directory).length === 0) {
    rmdirSync(directory);
    directory = dirname(directory);
  }
}

function readIfExists(path: string): Buffer | undefined {
  return existsSync(path) ? readFileSync(path) : undefined;
}

function same(left: Buffer | undefined, right: Buffer | undefined): boolean {
  if (left === undefined || right === undefined) {
    return left === right;
  }
  return left.equals(right);
}
