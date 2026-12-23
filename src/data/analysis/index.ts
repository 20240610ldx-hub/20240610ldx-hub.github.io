import type { Lang } from "../../i18n/ui";
import type { Analysis } from "./types";
import { upa } from "./upa";
import { liaoning } from "./liaoning";
import { smallholder } from "./smallholder";
import { governance } from "./governance";
import { sources } from "./sources";
import { technology } from "./technology";
import { politics } from "./politics";

export const ANALYSES: Record<string, Record<Lang, Analysis>> = {
  "urban-agriculture-cooling": upa,
  "liaoning-school-age": liaoning,
  "smallholder-response": smallholder,
  "local-governance": governance,
  "spinach-decimal-point": sources,
  "promised-years": technology,
  "us-china-export-controls": politics,
};
