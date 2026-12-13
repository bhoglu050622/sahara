import type { Locale } from "./locales";
import type { TermsFile } from "./terms-types";

import hiTerms from "../../../content/hi/terms.json";
import hiLatnTerms from "../../../content/hi-Latn/terms.json";
import enTerms from "../../../content/en-IN/terms.json";
import paTerms from "../../../content/pa/terms.json";
import bnTerms from "../../../content/bn/terms.json";
import mrTerms from "../../../content/mr/terms.json";
import teTerms from "../../../content/te/terms.json";
import taTerms from "../../../content/ta/terms.json";
import guTerms from "../../../content/gu/terms.json";
import knTerms from "../../../content/kn/terms.json";
import mlTerms from "../../../content/ml/terms.json";
import orTerms from "../../../content/or/terms.json";
import asTerms from "../../../content/as/terms.json";
import urTerms from "../../../content/ur/terms.json";

export const TERMS_PACKS: Record<Locale, TermsFile> = {
  hi: hiTerms as TermsFile,
  "hi-Latn": hiLatnTerms as TermsFile,
  "en-IN": enTerms as TermsFile,
  pa: paTerms as TermsFile,
  bn: bnTerms as TermsFile,
  mr: mrTerms as TermsFile,
  te: teTerms as TermsFile,
  ta: taTerms as TermsFile,
  gu: guTerms as TermsFile,
  kn: knTerms as TermsFile,
  ml: mlTerms as TermsFile,
  or: orTerms as TermsFile,
  as: asTerms as TermsFile,
  ur: urTerms as TermsFile,
};