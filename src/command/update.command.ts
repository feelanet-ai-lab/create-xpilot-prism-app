import { TemplateChannel, TemplateMergeReport } from "../types/template.type";
import { GitError, git } from "../utils/git.util";
import {
  readTemplateVersion,
  writeTemplateVersion,
} from "../utils/manifest.util";
import { mergeTemplate } from "../utils/template-merge.util";
import {
  downloadTemplate,
  findLatestTag,
  removeTemplate,
} from "../utils/template-release.util";
import { channelOfVersion } from "../utils/template-version.util";

export type UpdateResult = { message: string; hasConflict: boolean };

/**
 * 폴더의 템플릿을 그 채널의 최신 릴리스로 올린다. 지금 버전과 새 버전의 차이만 적용하므로 직접 고친 내용은 남는다.
 * 커밋하지 않는다 — 결과를 보고 충돌을 푼 뒤 사람이(또는 에이전트가) 커밋한다.
 *
 * 채널을 주지 않으면 지금 버전의 채널을 따른다(0.1.0-alpha → alpha).
 */
export function update(
  directory: string,
  channel: TemplateChannel | undefined,
): UpdateResult {
  const currentVersion = readTemplateVersion(directory);
  if (!currentVersion) {
    throw new Error(
      "xpilot-prism.yaml with xpilotPrismAppTemplateVersion was not found. Run this at the repository root.",
    );
  }
  assertCleanWorkTree(directory);

  const nextTag = findLatestTag(channel ?? channelOfVersion(currentVersion));
  const nextVersion = nextTag.slice(1);
  if (nextVersion === currentVersion) {
    return {
      message: `Already up to date (${currentVersion}).`,
      hasConflict: false,
    };
  }

  const base = downloadCurrentTemplate(currentVersion);
  const next = downloadTemplate(nextTag);
  try {
    const report = mergeTemplate(base, next, directory);
    writeTemplateVersion(directory, nextVersion);
    return {
      message: describe(report, currentVersion, nextVersion),
      hasConflict: report.conflicted.length > 0,
    };
  } finally {
    removeTemplate(base);
    removeTemplate(next);
  }
}

/**
 * 커밋하지 않은 변경이 있으면 멈춘다. 병합은 파일을 그 자리에서 고치므로, 깨끗한 상태에서 시작해야 결과가 마음에 들지 않을 때
 * `git checkout .` 으로 되돌릴 수 있다. git 저장소가 아닌 폴더는 확인할 방법이 없어 그대로 진행한다.
 */
function assertCleanWorkTree(directory: string): void {
  let changes: string;
  try {
    changes = git(["status", "--porcelain"], directory);
  } catch (error) {
    if (error instanceof GitError && error.status !== null) {
      return;
    }
    throw error;
  }
  if (changes.trim() !== "") {
    throw new Error(
      "Commit or stash your changes first. The update edits files in place.",
    );
  }
}

function downloadCurrentTemplate(version: string): string {
  try {
    return downloadTemplate(`v${version}`);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Could not get the current template release v${version}, which the update starts from: ${reason}`,
    );
  }
}

function describe(
  report: TemplateMergeReport,
  currentVersion: string,
  nextVersion: string,
): string {
  const lines = [`Updated the template ${currentVersion} -> ${nextVersion}.`];
  appendPaths(lines, "Added", report.added);
  appendPaths(lines, "Updated", report.updated);
  appendPaths(lines, "Merged with your changes", report.merged);
  appendPaths(lines, "Removed", report.removed);
  appendPaths(
    lines,
    "Left as is",
    report.skipped.map((item) => `${item.path} (${item.reason})`),
  );
  appendPaths(
    lines,
    "CONFLICT - resolve the <<<<<<< markers in",
    report.conflicted,
  );
  lines.push(
    "",
    "Nothing was committed. Reinstall dependencies, run the checks, then commit.",
  );
  return lines.join("\n");
}

function appendPaths(lines: string[], title: string, paths: string[]): void {
  if (paths.length > 0) {
    lines.push("", `${title}:`, ...paths.map((path) => `  ${path}`));
  }
}
