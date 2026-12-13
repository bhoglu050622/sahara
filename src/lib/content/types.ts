export type PackStatus = "draft" | "reviewed" | "voiced" | "live";

export type PromptEntry = { display: string; spoken: string };

export type LocaleStatusFile = {
  status: PackStatus;
  reviewer?: string;
  reviewedAt?: string;
};