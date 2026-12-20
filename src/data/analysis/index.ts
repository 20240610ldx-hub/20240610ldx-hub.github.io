import type { Lang } from "../../i18n/ui";
import type { Analysis } from "./types";
import { upa } from "./upa";
import { liaoning } from "./liaoning";
import { smallholder } from "./smallholder";
import { governance } from "./governance";

export const ANALYSES: Record<string, Record<Lang, Analysis>> = {
  "urban-agriculture-cooling": upa,
  "liaoning-school-age": liaoning,
  "smallholder-response": smallholder,
  "local-governance": governance,
};
