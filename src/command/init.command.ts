import { cpSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { TemplateChannel } from "../types/template.type";
import { hasManifest } from "../utils/manifest.util";
import {
  downloadTemplate,
  findLatestTag,
  listFiles,
  removeTemplate,
} from "../utils/template-release.util";

/**
 * 폴더에 템플릿을 처음 넣는다. 이미 있는 파일은 하나도 덮어쓰지 않는다 — 겹치는 파일이 있으면 아무것도 쓰지 않고 끝낸다.
 * Prism 이 레포지토리를 연결할 때 하는 일과 같은 내용을 넣으므로, 연결할 때 템플릿을 받은 레포지토리에서는 쓸 일이 없다.
 */
export function init(directory: string, channel: TemplateChannel): string {
  if (hasManifest(directory)) {
    throw new Error(
      "This folder already has the template (xpilot-prism.yaml exists). Use `update` instead.",
    );
  }
  const tag = findLatestTag(channel);
  const template = downloadTemplate(tag);
  try {
    const existing = listFiles(template).filter((path) =>
      existsSync(join(directory, path)),
    );
    if (existing.length > 0) {
      throw new Error(
        `These files already exist and would be overwritten: ${existing.slice(0, 5).join(", ")}${existing.length > 5 ? ", ..." : ""}`,
      );
    }
    mkdirSync(directory, { recursive: true });
    cpSync(template, directory, { recursive: true });
  } finally {
    removeTemplate(template);
  }
  return `Added the template ${tag}. Review the files and commit them.`;
}
