import { TemplateChannel } from "../types/template.type";

/** 받을 수 있는 릴리스 태그. 빌드 번호가 없는 -beta 는 예전에 나간 릴리스이고, 같은 버전의 빌드보다 앞선 것으로 본다. */
const TAG_PATTERN = /^v(\d+)\.(\d+)\.(\d+)(?:-beta(?:-(\d+))?)?$/;

/** 버전이 속한 채널. 접미사가 없으면 stable 이다. 없어진 alpha 를 받은 레포지토리는 beta 로 이어 간다. */
export function channelOfVersion(version: string): TemplateChannel {
  return version.includes("-") ? "beta" : "stable";
}

/**
 * 태그 목록에서 그 채널의 가장 높은 버전의 태그. 없으면 undefined.
 * beta 는 같은 버전이 빌드마다 나가므로(릴리스 파이프라인) 빌드 번호까지 숫자로 견준다.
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
  for (const index of [1, 2, 3, 4]) {
    const difference =
      Number(leftParts[index] ?? 0) - Number(rightParts[index] ?? 0);
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
}
