import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import {
  TEMPLATE_REPOSITORY_ENV,
  TEMPLATE_REPOSITORY_URL,
} from "../constant/template.constant";
import { TemplateChannel } from "../types/template.type";
import { git } from "./git.util";
import { latestTagOf } from "./template-version.util";

function templateRepositoryUrl(): string {
  return process.env[TEMPLATE_REPOSITORY_ENV] || TEMPLATE_REPOSITORY_URL;
}

/** 그 채널의 가장 최근 릴리스 태그. 없으면 던진다. */
export function findLatestTag(channel: TemplateChannel): string {
  const tags = git(["ls-remote", "--tags", "--refs", templateRepositoryUrl()])
    .split("\n")
    .map((line) => line.split("refs/tags/")[1])
    .filter((tag) => tag !== undefined);
  const tag = latestTagOf(tags, channel);
  if (!tag) {
    throw new Error(`No ${channel} release of the template was found.`);
  }
  return tag;
}

/**
 * 태그의 템플릿을 임시 폴더에 받고 그 폴더를 돌려준다. 다 쓰면 removeTemplate 로 지운다.
 * 줄 끝을 바꾸지 않고 받는다(core.autocrlf=false) — Windows 에서 CRLF 로 바뀌면 고치지 않은 파일도 바뀐 것으로 보인다.
 */
export function downloadTemplate(tag: string): string {
  const directory = mkdtempSync(join(tmpdir(), "xpilot-prism-template-"));
  git([
    "-c",
    "core.autocrlf=false",
    "-c",
    "advice.detachedHead=false",
    "clone",
    "--quiet",
    "--depth",
    "1",
    "--branch",
    tag,
    templateRepositoryUrl(),
    directory,
  ]);
  rmSync(join(directory, ".git"), { recursive: true, force: true });
  return directory;
}

export function removeTemplate(directory: string): void {
  rmSync(directory, { recursive: true, force: true });
}

/** 폴더 아래 모든 파일의 상대 경로. OS 와 상관없이 "/" 로 나눈다. */
export function listFiles(directory: string): string[] {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative(directory, join(entry.parentPath, entry.name))
        .split(sep)
        .join("/"),
    );
}
