import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  MANIFEST_FILE,
  MANIFEST_VERSION_KEY,
} from "../constant/template.constant";

const VERSION_LINE = new RegExp(
  `^${MANIFEST_VERSION_KEY}:[ \\t]*(\\S+)[ \\t]*$`,
  "m",
);

export function hasManifest(directory: string): boolean {
  return existsSync(join(directory, MANIFEST_FILE));
}

/** 표식 파일에 적힌 템플릿 버전. 파일이나 키가 없으면 던진다. */
export function readTemplateVersion(directory: string): string {
  const version = hasManifest(directory)
    ? VERSION_LINE.exec(
        readFileSync(join(directory, MANIFEST_FILE), "utf8"),
      )?.[1]
    : undefined;
  if (!version) {
    throw new Error(
      `${MANIFEST_FILE} with ${MANIFEST_VERSION_KEY} was not found. Run this at the repository root.`,
    );
  }
  return version;
}

/**
 * 표식 파일의 버전 줄만 바꾼다. 파일을 통째로 병합하지 않는 까닭: 이 파일의 다른 줄(테넌시 · 앱 id)은 레포지토리마다 값이
 * 다르고 버전 줄과 붙어 있어, 줄 단위 병합이 매번 충돌로 끝난다.
 */
export function writeTemplateVersion(directory: string, version: string): void {
  const path = join(directory, MANIFEST_FILE);
  writeFileSync(
    path,
    readFileSync(path, "utf8").replace(
      VERSION_LINE,
      `${MANIFEST_VERSION_KEY}: ${version}`,
    ),
  );
}
