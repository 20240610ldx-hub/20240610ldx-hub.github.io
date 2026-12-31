import type { Study, L } from '../research';
import type { Note } from '../records';
import type { DownloadInfo } from '../downloads';
import type { Lang } from '../../i18n/ui';
import type { Analysis, Block } from '../analysis/types';
import type { AnalysisLayout } from '../analysis/layout';
import { powerStory } from './ai-water-energy';
import { cityStory } from './shrinking-cities';

const pair = (zh:string, en:string):L => ({zh,en});
const edition = pair('城市的尺度','City Measures');
const city='shrinking-cities', power='ai-water-energy';
export const stories = { [city]:cityStory, [power]:powerStory };
export type Feature = keyof typeof stories;

function study(slug:Feature):Study {
  const story=stories[slug], energy=slug===power;
  const sources=pair('份资料',' sources');
  return {
    slug, date:'2026-12-30', field:energy?'natural':'social',topic:energy?'technology':'population',
    cover:energy?{scene:'board',tone:'gray'}:{scene:'tree',tone:'heather'},
    title:story.title,dek:story.dek,period:energy?pair('2023—2030（含展望）','2023–2030, including projections'):pair('人口序列 2010—2020','Population series, 2010–2020'),
    hero:story.intro.map(text=>({text,from:edition})),
    intro:{before:edition,count:String(story.sources.length),after:sources,tail:story.dek},
    dots:{caption:edition,unit:'份',groups:[{code:sources,n:story.sources.length,tone:'sky'}]},
    findings:story.sections.map(({title,paragraphs},i)=>({id:`part-${i+1}`,title,body:paragraphs,deck:[]})),
    method:{lead:story.method,steps:[]},caveat:story.limits,avail:{line:pair('下载数字与复算说明','Data and replication notes')},
    closing:{statement:story.judgment,links:[{label:edition,href:'/research/international'}]},pages:['overview','download'],
  };
}
export const newStudies=[study(power),study(city)];

export const featureNotes:Record<Feature,Note>={
  [power]:{
    source:pair('美国伯克利实验室、国际能源署、爱尔兰中央统计局及三家运营商披露。','Berkeley Lab, the IEA, Ireland’s CSO and three operators’ disclosures.'),
    method:powerStory.method,
    evidence:{
      fact:pair('爱尔兰 2024 年数据中心用电占全国计量用电的 22%，未拆出 AI。','In Ireland, data centres accounted for 22% of metered electricity in 2024. AI was not separated.'),
      estimate:pair('按美国 2023 年估算，发电间接耗水约为现场耗水的十二倍。','In the 2023 US estimate, electricity generation consumed about twelve times as much water as the facilities themselves.'),
      scenario:pair('固定 1 MW IT 负载，改变两套冷却参数与共同的供电耗水强度，比较总耗水。','Hold IT load at 1 MW, vary the two cooling setups and their shared supply intensity, and compare total consumption.'),
      judgment:powerStory.judgment,
    },
  },
  [city]:{
    source:pair('美国、日本普查，开姆尼茨登记册与莱比锡年鉴；联合国、经合组织及市政文件。','US and Japanese censuses, Chemnitz register, Leipzig yearbook, UN, OECD and municipal records.'),
    method:cityStory.method,
    evidence:{
      fact:pair('底特律两次普查人口为 713,777（2010 年）与 639,111（2020 年）。','Detroit counted 713,777 people in 2010 and 639,111 in 2020.'),
      estimate:pair('莱比锡两套官方序列各自复算，五年都增长约 6.6%。','Each Leipzig series independently gives about 6.6% growth in five years.'),
      scenario:pair('固定成本不变的假设与三校通学实验均非实测。','Both the constant-cost calculation and three-school exercise are hypothetical.'),
      judgment:cityStory.judgment,
    },
  },
};

// The study registry and both reading layouts share the same ordered paragraphs and section IDs.
function report(s:Study,lang:Lang):{analysis:Analysis;layout:AnalysisLayout}{
  const story=stories[s.slug as Feature], zh=lang==='zh';
  const blocks:Block[]=[{id:'start',h:edition[lang]},...story.intro.map(p=>p[lang])];
  for(const [i,f] of s.findings.entries()){
    const {refs}=story.sections[i];
    const citations=refs.map(n=>`<sup><a href="#source-${n}">[${n}]</a></sup>`).join(' ');
    blocks.push({id:f.id,h:f.title[lang]},...f.body.map((p,j)=>p[lang]+(j===f.body.length-1&&citations?' '+citations:'')));
    if(i===1) blocks.push({slot:'observations'});
    if(i===(s.slug===city?3:4)) blocks.push({slot:'counterpoint'}, {slot:'experiment'});
    if(s.slug===power && i===4) blocks.push(zh?
      '代入美国报告的 4.52，甲全年在现场少耗 5,956.8 立方米，发电侧却多耗 5,939.28 立方米。两数相抵，只剩 17.52 立方米。这笔差额还不到现场节水量的千分之三。供电系数从 4.52 改成 4.54，方向就倒过来了。全国年均数能拿来验算，却不足以替一块选址拍板。':
      'At the US estimate of 4.52, switching to A saves 5,956.8 m³ on site but adds 5,939.28 m³ at generation each year. Only 17.52 m³ remains, less than three thousandths of the local saving. Move the factor from 4.52 to 4.54 and the verdict reverses. A national annual average can check the arithmetic, but cannot decide a site.');
    if(s.slug===city && i===3) blocks.push(zh?
      '只看平均数，撤中校的代价高于撤北校：前者全体学生单程合计多走 304 人公里，后者多走 188 人公里。若问最远那个孩子呢？撤中校后最远是 1.9 公里，撤北校却到了 2.2 公里。两种问法，保哪所学校的先后次序就换了。':
      'By the mean alone, closing Central is worse than closing North: 304 extra pupil-km each way against 188. Look instead at the longest journey. It reaches 1.9 km if Central closes, but 2.2 km if North closes. The order of priority reverses.');
  }
  if(s.slug===city) blocks.push(`<a href="${zh?'':'/en'}/research/liaoning-school-age/analysis/">${zh?'另读：辽宁学龄人口的情景推算':'Related analysis: school-age projections for Liaoning'} ↗</a>`);
  blocks.push({note:story.judgment[lang],title:zh?'我的判断':'My reading'}, {h:zh?'资料与出处':'Sources',id:'sources'},{slot:'references'});
  return {
    analysis:{title:s.title[lang],dek:s.dek[lang],date:zh?'2026 年 12 月':'December 2026',minutes:8,blocks,notes:[]},
    layout:{intro:'start',patterns:[],setupPlacement:'back',setup:[story.method[lang]],findings:s.findings.map(f=>({id:f.id,h:f.title[lang]})),after:[],appendix:['sources'],
      authors:[zh?'Dongxu Lee 整理资料、复算并设计交互实验。插画由 Codex 生成；开场动画中的数字与正文共用数据。':'Sources, calculations and experiments by Dongxu Lee. Illustrations generated with Codex. The opening and report share the same data.']},
  };
}
const reports=newStudies.map(s=>({slug:s.slug,zh:report(s,'zh'),en:report(s,'en')}));
export const featureReports=Object.fromEntries(reports.map(r=>[r.slug,{zh:r.zh.analysis,en:r.en.analysis}]));
export const featureLayouts=Object.fromEntries(reports.map(r=>[r.slug,{zh:r.zh.layout,en:r.en.layout}]));

function download(slug:Feature):DownloadInfo{
  const story=stories[slug], energy=slug===power;
  const fields: [string,L][] = energy ? [
    ['region, year, metric',pair('地区、年份及指标。全链条分解的年份为出版年。','Region, year and metric. Value-chain shares use publication year.')],
    ['value, unit',pair('原数或约数；1 billion L = 10 亿升，1 TWh = 10 亿千瓦时。','Reported or rounded number. 1 TWh = one billion kWh.')],
    ['status',pair('reported 为电表汇总，estimate 为估算，scenario 为展望。','Metered (reported), estimated (estimate) or projected (scenario).')],
  ] : [
    ['place, country',pair('城市与所在国家。','City and country.')],
    ['start, end, before, after',pair('起止年份与对应人口，单位为人。','Initial and final years and respective populations, in persons.')],
    ['registerBefore, registerAfter',pair('仅莱比锡另列主要居所登记人口。','Leipzig only: alternative main-residence register counts.')],
  ];
  fields.push(['url, note',pair('原始来源与口径。若起点另有来源，见 startUrl。','Source and scope. A separate baseline source appears as startUrl where needed.')]);
  return {
    intro:[story.method],files:[{format:'JSON',path:`/data/research/${slug}/${energy?'accounts':'cities'}.json`,title:energy?pair('水电账目及来源','Water and power accounts'):pair('四城人口端点','Population endpoints for four cities'),about:featureNotes[slug].source,fields}],
    steps:energy?[
      pair('美国：用 176 × 4.52 复算发电耗水（十亿升）；报告原文为近 800，留意舍入。','US generation water: 176 × 4.52 in billion litres. The report rounds to nearly 800.'),
      pair('爱尔兰：6.969 ÷ 6.335 − 1。不可把数据中心总量等同 AI。','Ireland: 6.969 ÷ 6.335 − 1. Data-centre totals include non-AI loads.'),
      pair('示意：876 万 IT 千瓦时 ×（现场强度 + PUE × 供电强度），得升。甲乙初值（PUE，现场强度）为（1.35，0.02）、（1.20，0.70），供电强度 4。','Scenario: 8.76 million IT kWh × (site intensity + PUE × grid intensity) gives litres. Initial (PUE, site) pairs: (1.35, 0.02), (1.20, 0.70); grid: 4.'),
    ]:[
      pair('先查 note，按城市分别计算 after / before − 1。','Check the definition in note and calculate after / before − 1 by city.'),
      pair('复合年率为 (after / before)^(1 / (end − start)) − 1。固定总成本假设下人均负担变化为 before / after − 1。','Annualised change: (after / before)^(1 / (end − start)) − 1. Per-user change under constant fixed costs: before / after − 1.'),
      pair('学校示意的学生数和距离表附在正文实验中。每条街选开放学校的最小距离，按学生数加权求均值。各校人数超过假设容量的部分求和，是无法就近入学的人数下限。','Pupil counts and assumed distances are in the article. Take the minimum over open schools for each street, then weight by pupils. Sum positive school-level excesses over assumed capacity to bound how many cannot attend the nearest school.'),
    ],left:[story.limits],version:pair('2026 年 12 月 · 第一版','December 2026 · First edition'),
    bibtex:`@misc{lee2026${energy?'water':'cities'},\n  author = {Lee, Dongxu},\n  title = {${story.title.en}},\n  year = {2026},\n  url = {https://20240610ldx-hub.github.io/en/research/${slug}/}\n}`,
  };
}
export const featureDownloads={ [power]:download(power), [city]:download(city) };
