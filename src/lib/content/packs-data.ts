import type { Locale } from "./locales";
import type { LocaleStatusFile, PromptEntry } from "./types";

import asPrompts from "../../../content/as/prompts.json";
import asStatus from "../../../content/as/STATUS.json";
import bnPrompts from "../../../content/bn/prompts.json";
import bnStatus from "../../../content/bn/STATUS.json";
import enPrompts from "../../../content/en-IN/prompts.json";
import enStatus from "../../../content/en-IN/STATUS.json";
import guPrompts from "../../../content/gu/prompts.json";
import guStatus from "../../../content/gu/STATUS.json";
import hiPrompts from "../../../content/hi/prompts.json";
import hiStatus from "../../../content/hi/STATUS.json";
import hiLatnPrompts from "../../../content/hi-Latn/prompts.json";
import hiLatnStatus from "../../../content/hi-Latn/STATUS.json";
import knPrompts from "../../../content/kn/prompts.json";
import knStatus from "../../../content/kn/STATUS.json";
import mlPrompts from "../../../content/ml/prompts.json";
import mlStatus from "../../../content/ml/STATUS.json";
import mrPrompts from "../../../content/mr/prompts.json";
import mrStatus from "../../../content/mr/STATUS.json";
import orPrompts from "../../../content/or/prompts.json";
import orStatus from "../../../content/or/STATUS.json";
import paPrompts from "../../../content/pa/prompts.json";
import paStatus from "../../../content/pa/STATUS.json";
import taPrompts from "../../../content/ta/prompts.json";
import taStatus from "../../../content/ta/STATUS.json";
import tePrompts from "../../../content/te/prompts.json";
import teStatus from "../../../content/te/STATUS.json";
import urPrompts from "../../../content/ur/prompts.json";
import urStatus from "../../../content/ur/STATUS.json";

export const PROMPT_PACKS: Record<Locale, Record<string, PromptEntry>> = {
  hi: hiPrompts as Record<string, PromptEntry>,
  "hi-Latn": hiLatnPrompts as Record<string, PromptEntry>,
  "en-IN": enPrompts as Record<string, PromptEntry>,
  pa: paPrompts as Record<string, PromptEntry>,
  bn: bnPrompts as Record<string, PromptEntry>,
  mr: mrPrompts as Record<string, PromptEntry>,
  te: tePrompts as Record<string, PromptEntry>,
  ta: taPrompts as Record<string, PromptEntry>,
  gu: guPrompts as Record<string, PromptEntry>,
  kn: knPrompts as Record<string, PromptEntry>,
  ml: mlPrompts as Record<string, PromptEntry>,
  or: orPrompts as Record<string, PromptEntry>,
  as: asPrompts as Record<string, PromptEntry>,
  ur: urPrompts as Record<string, PromptEntry>,
};

export const LOCALE_STATUS: Record<Locale, LocaleStatusFile> = {
  hi: hiStatus as LocaleStatusFile,
  "hi-Latn": hiLatnStatus as LocaleStatusFile,
  "en-IN": enStatus as LocaleStatusFile,
  pa: paStatus as LocaleStatusFile,
  bn: bnStatus as LocaleStatusFile,
  mr: mrStatus as LocaleStatusFile,
  te: teStatus as LocaleStatusFile,
  ta: taStatus as LocaleStatusFile,
  gu: guStatus as LocaleStatusFile,
  kn: knStatus as LocaleStatusFile,
  ml: mlStatus as LocaleStatusFile,
  or: orStatus as LocaleStatusFile,
  as: asStatus as LocaleStatusFile,
  ur: urStatus as LocaleStatusFile,
};

import masterJson from "../../../content/en/master.json";

export const MASTER_PROMPTS = masterJson.prompts as Record<
  string,
  { placeholders: string[]; maxWords: number; intent: string; safetyCritical: boolean }
>;