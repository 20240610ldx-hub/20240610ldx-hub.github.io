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
import { yellowRiverSilt } from "./yellow-river-silt";
import { grainMovesNorth } from "./grain-moves-north";
import { switchboard } from "./switchboard-operators";
import { examinationMobility } from "./examination-mobility";
import { sovietCollapse } from "./soviet-collapse";
import { birth } from "./birth-hours";
import { thinningMoneyReport } from "./thinning-money";
import { lostWorks } from "./lost-works";
import { supplyChainReport } from "./supply-chain";

import { featureReports } from "../studies/city-measures";
import { waterAccount } from "./water-account";

export const ANALYSES: Record<string, Record<Lang, Analysis>> = {
  ...featureReports,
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
  "yellow-river-silt": yellowRiverSilt,
  "grain-moves-north": grainMovesNorth,
  "switchboard-operators": switchboard,
  "examination-mobility": examinationMobility,
  "soviet-collapse": sovietCollapse,
  "birth-hours": birth,
  "thinning-money": thinningMoneyReport,
  // rebuilt: takes the place of the entry city-measures.ts still writes for it
  "ai-water-energy": waterAccount,
  "lost-works": lostWorks,
  "supply-chain": supplyChainReport,
};
