/** 템플릿 릴리스가 올라가는 레포지토리. Prism 이 레포지토리를 연결할 때 받는 곳과 같다. */
export const TEMPLATE_REPOSITORY_URL =
  "https://github.com/feelanet-ai-lab/xpilot-prism-app-template.git";

/** 위 주소를 바꾸는 환경변수. 사내 미러를 쓰는 환경과 테스트가 쓴다. */
export const TEMPLATE_REPOSITORY_ENV = "XPILOT_PRISM_TEMPLATE_REPOSITORY";

/** 템플릿 맨 위의 표식 파일. 이 파일이 있으면 Prism App 으로 꾸려진 레포지토리다. */
export const MANIFEST_FILE = "xpilot-prism.yaml";

/** 표식 파일에서 템플릿 버전을 적는 키. 릴리스 태그는 이 값 앞에 "v" 를 붙인 것이다. */
export const MANIFEST_VERSION_KEY = "xpilotPrismAppTemplateVersion";

/** 릴리스 채널. 태그 끝이 채널을 말한다: v0.1.0-alpha · v0.1.0-beta · v0.1.0(stable). */
export const TEMPLATE_CHANNELS = ["alpha", "beta", "stable"] as const;

/**
 * 병합하지 않는 잠금 파일. 양쪽에서 모두 바뀌면 줄 단위 병합이 뜻 없는 결과를 만든다 — 그대로 두고 다시 설치하라고 알린다.
 */
export const LOCK_FILE_NAMES = [
  "pnpm-lock.yaml",
  "package-lock.json",
  "yarn.lock",
  "uv.lock",
];
