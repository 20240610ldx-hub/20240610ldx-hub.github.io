/** What the "promised years" study's download page offers (data/downloads.ts). */
import type { DownloadInfo } from "../downloads";
import { N } from "../forms/board";

const base = "/data/research/promised-years";
export const TECH_DOWNLOAD: DownloadInfo = {
  intro: [
    {
      zh: `这里是研究用的全表：${N.all} 项写明年份的公开承诺，每项一行，记着谁、哪天、说了什么、说的是哪一年、后来怎样，以及承诺和结局各自的出处。报告里的每个数都从这张表算出。`,
      en: `This is the whole table behind the study: ${N.all} public promises that named a year, one to a row, with who made it, on what day, in what words, for which year, what came of it, and where the promise and its outcome can be read. Every number in the report is worked out from it.`,
    },
    {
      zh: "判定日是 2026 年 12 月 22 日。未到期的承诺会陆续到期，届时结局那几列需要更新。",
      en: "Everything was judged on 22 December 2026. As more promises fall due, the outcome columns will need bringing up to date.",
    },
  ],
  files: [
    {
      path: `${base}/promises.csv`,
      title: { zh: "承诺全表", en: "All promises" },
      format: "CSV",
      about: { zh: "每项承诺一行，中英文各有一列。", en: "One row to a promise, with columns in Chinese and in English." },
      fields: [
        ["id", { zh: "编号：m 月球、f 聚变、d 无人车、b 固态电池", en: "Number: m Moon, f fusion, d driverless cars, b solid-state batteries" }],
        ["technology, technology_zh", { zh: "技术", en: "Technology" }],
        ["promiser, promiser_zh", { zh: "承诺人：公司、机构或政府，括号里是说话的人", en: "Who promised: a company, agency or government, with the speaker in brackets" }],
        ["milestone, milestone_zh", { zh: "承诺做到的事", en: "What was to be done" }],
        ["scope", { zh: "范围：prototype 样机或实验，pilot 小范围，scale 成规模", en: "Scope: prototype, pilot (limited service or first units) or scale" }],
        ["said_on", { zh: "说话的日期", en: "The day it was said" }],
        ["wording, wording_zh", { zh: "原话里关于时间的说法", en: "How the time was put" }],
        ["promised_year", { zh: "原话允许的最晚一年", en: "The last year the words allow" }],
        ["lead_years", { zh: "所说年份减去说话那年", en: "Year promised minus year said" }],
        ["outcome", { zh: "结局：kept 按时，late 晚到，overdue 到期未到，withdrawn 撤回或改期，open 未到期", en: "Result: kept, late, overdue, withdrawn or open (not yet due)" }],
        ["done_on, slip_years", { zh: "做到的日期，晚了几年", en: "The day it was done, and the years late" }],
        ["years_overdue", { zh: "到期未到的，已过几年", en: "For those overdue, years past the date" }],
        ["note, note_zh", { zh: "说明", en: "Remarks" }],
        ["source_url, outcome_url, read_on", { zh: "承诺的出处，结局的出处，读取日期", en: "Source of the promise, source of the outcome, and the day both were read" }],
      ],
    },
    {
      path: `${base}/promises.json`,
      title: { zh: "承诺全表", en: "All promises" },
      format: "JSON",
      about: { zh: "同一份表，附判定日。", en: "The same table, with the day it was judged." },
    },
  ],
  steps: [
    { zh: "先筛掉 outcome 为 open 的行，再算比例；没有到期的承诺既不算做到，也不算落空。", en: "Set aside the rows whose outcome is open before working out any share: a promise not yet due is neither met nor missed." },
    { zh: "到期未到的行，years_overdue 是“至少晚了几年”，不要和 slip_years 放在一起取平均。", en: "For overdue rows, years_overdue is the least the delay can be; do not average it together with slip_years." },
    { zh: "同一个承诺人会出现几次。要看承诺人之间的差别，先按 promiser 归并。", en: "Some speakers appear several times. To compare speakers, group by promiser first." },
    { zh: "对结局有疑问，打开 outcome_url 看原文；规则见报告附录。", en: "If a result looks doubtful, open outcome_url and read the page; the rule is in the report’s appendix." },
  ],
  left: [
    { zh: "没有写明年份的说法，例如“很快”“未来几年”。", en: "Statements without a year, such as “soon” or “in the coming years”." },
    { zh: "分析师、记者和学者的预测：他们不是要去做这件事的人。", en: "Forecasts by analysts, journalists and academics, who are not the ones who would have to do it." },
    { zh: "结局或范围说不清的几项，报告附录里写了是哪几项。", en: "A few whose result or scope could not be settled; the report’s appendix names them." },
    { zh: "原文全文。网页各有版权，表里只有链接和关于时间的几个字。", en: "The texts themselves. The pages are under their own copyright; the table holds only links and the few words about time." },
  ],
  version: { zh: "第 1 版 · 2026 年 12 月 22 日", en: "Version 1 · 22 December 2026" },
  bibtex: `@misc{lee2026promised,
  author = {Lee, Dongxu},
  title  = {The year they named: ${N.all} dated promises of new technology, 2004--2026},
  year   = {2026},
  note   = {Version 1. Judged on 22 December 2026},
  url    = {https://20240610ldx-hub.github.io/en/research/promised-years/download}
}`,
};
