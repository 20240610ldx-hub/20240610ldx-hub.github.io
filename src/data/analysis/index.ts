import type { Lang } from "../../i18n/ui";
import type { Analysis } from "./types";
import { upa } from "./upa";
import { liaoning } from "./liaoning";
import { smallholder } from "./smallholder";
import { governance } from "./governance";
import { sources } from "./sources";
import { technology } from "./technology";
import { politics } from "./politics";
import { institutions } from "./institutions";
import { solarTermsReport } from "./solar-terms";
import { yangtzeBan } from "./yangtze-ban";
import { firstBend } from "./first-bend";
import { kaifeng } from "./kaifeng";

export const ANALYSES: Record<string, Record<Lang, Analysis>> = {
  "urban-agriculture-cooling": upa,
  "liaoning-school-age": liaoning,
  "smallholder-response": smallholder,
  "local-governance": governance,
  "spinach-decimal-point": sources,
  "promised-years": technology,
  "us-china-export-controls": politics,
  "necessity-and-chance": institutions,
  "solar-terms": solarTermsReport,
  "yangtze-ban": yangtzeBan,
  "first-bend": firstBend,
  kaifeng,
};
