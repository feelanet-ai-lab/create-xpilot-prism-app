import { TemplateChannel } from "../types/template.type";
import { readTemplateVersion } from "../utils/manifest.util";
import { findLatestTag } from "../utils/template-release.util";
import { channelOfVersion } from "../utils/template-version.util";

/**
 * 폴더의 템플릿 버전과 그 채널의 최신 버전을 보여 준다. 파일을 고치지 않으므로 커밋하지 않은 변경이 있어도 된다.
 * 채널을 주지 않으면 update 와 같이 지금 버전의 채널을 따른다 — 여기서 새 버전이라고 한 것이 update 가 받는 것이다.
 */
export function status(
  directory: string,
  channel: TemplateChannel | undefined,
): string {
  const currentVersion = readTemplateVersion(directory);
  const targetChannel = channel ?? channelOfVersion(currentVersion);
  const latestVersion = findLatestTag(targetChannel).slice(1);

  return [
    `Current version: ${currentVersion}`,
    `Latest version:  ${latestVersion} (${targetChannel} channel)`,
    latestVersion === currentVersion
      ? "Already up to date."
      : "A different release is available. Run `update` to apply it.",
  ].join("\n");
}
