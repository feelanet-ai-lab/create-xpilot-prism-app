import { TemplateChannel } from "../types/template.type";

const TAG_PATTERN = /^v(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta))?$/;

/** 버전이 속한 채널. 접미사가 없으면 stable 이다. */
export function channelOfVersion(version: string): TemplateChannel {
  if (version.endsWith("-alpha")) {
    return "alpha";
  }
  return version.endsWith("-beta") ? "beta" : "stable";
}

/**
 * 태그 목록에서 그 채널의 가장 높은 버전의 태그. 없으면 undefined.
 * 채널마다 버전 하나에 릴리스가 한 번만 나가므로(릴리스 파이프라인) 가장 높은 버전이 가장 최근 릴리스다.
 */
export function latestTagOf(
  tags: string[],
  channel: TemplateChannel,
): string | undefined {
  return tags
    .filter((tag) => TAG_PATTERN.test(tag) && channelOfVersion(tag) === channel)
    .sort(compareTags)
    .at(-1);
}

function compareTags(left: string, right: string): number {
  const leftParts = TAG_PATTERN.exec(left) ?? [];
  const rightParts = TAG_PATTERN.exec(right) ?? [];
  for (const index of [1, 2, 3]) {
    const difference = Number(leftParts[index]) - Number(rightParts[index]);
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
}
