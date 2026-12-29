import { TEMPLATE_CHANNELS } from "../constant/template.constant";

export type TemplateChannel = (typeof TEMPLATE_CHANNELS)[number];

/** update 가 파일마다 한 일. 값은 레포지토리 맨 위 기준 경로("/" 로 나눈다)다. */
export type TemplateMergeReport = {
  /** 템플릿에 새로 생겨 더한 파일. */
  added: string[];
  /** 고치지 않은 파일이라 새 템플릿의 것으로 바꾼 파일. */
  updated: string[];
  /** 양쪽에서 바뀌었고 충돌 없이 합친 파일. */
  merged: string[];
  /** 템플릿에서 없어졌고 고치지 않은 파일이라 지운 파일. */
  removed: string[];
  /** 충돌 표시(<<<<<<<)가 남은 파일. 사람이 풀어야 한다. */
  conflicted: string[];
  /** 손대지 않고 남긴 파일과 그 까닭. */
  skipped: { path: string; reason: string }[];
};
