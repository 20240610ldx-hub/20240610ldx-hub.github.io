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
    coverLabel:energy ? pair('黑色插头触到蓝色水面，漾开三道白色涟漪。','A black plug touches blue water, sending out three white ripples.')
      : pair('一条白线从公寓的白窗出发，绕过大片红色空地，通向一枚白方块。','A white line detours from a window across a red expanse towards a lone white square.'),
    title:story.title,dek:story.dek,period:energy?pair('2023—2030（含展望）','2023–2030, including projections'):pair('芝加哥 2013 · 国际对照 1980—2026','Chicago 2013 · comparisons 1980–2026'),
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
    source:pair('芝加哥大学撤校追踪、底特律通学估计、日本教育委员会与家长访谈；四城人口记录。','UChicago enrolment study, Detroit driving estimates, Japanese municipal records and parent interviews, and four cities’ counts.'),
    method:cityStory.method,
    evidence:{
      fact:pair('芝加哥撤校后回到学区的 10,062 名学生中，3,464 人去了指定校以外的公校。','Of 10,062 pupils back in Chicago public schools, 3,464 enrolled elsewhere than assigned.'),
      estimate:pair('指定校实际接到 6,598 人，占秋季回流的 65.6%、五月原册的 61.6%。','6,598 pupils took up the assigned place: 65.6% of returners or 61.6% of the May roll.'),
      scenario:pair('固定成本不变的假设与三校通学实验均非实测。','Both the constant-cost calculation and three-school exercise are hypothetical.'),
      judgment:cityStory.judgment,
    },
  },
};

// Which figure stands inside which chapter of the closures study, by the chapter's Chinese title (tests check the keys).
export const cityFigures:Record<string,string>={
  '消失了 47 个校名，关了几扇门？':'file', '名单落在谁身上':'who', '秋天少了谁，又多了谁？':'pupils', '半英里以外，哪一步变难了？':'conditions',
  '名单上的好学校，报名册上的好学校':'choices', '换了学校以后，成绩呢？':'scores', '撤校之后：人还在减少':'enrolment',
  '底特律：最近的学校，常常不是就读的学校':'drive', '日本：校车也写在合并方案里':'bus', '四座城市：下降不是同一种速度':'observations',
};
// the seat experiment follows this chapter
export const seatsChapter='把同一批孩子排两次';

// The study registry and both reading layouts share the same ordered paragraphs and section IDs.
function report(s:Study,lang:Lang):{analysis:Analysis;layout:AnalysisLayout}{
  const story=stories[s.slug as Feature], zh=lang==='zh';
  const cite=(n:number)=>`<sup><a href="#source-${n}">[${n}]</a></sup>`;
  const blocks:Block[]=[{id:'start',h:edition[lang]},...story.intro.map(p=>p[lang].replace(/\[(\d+)\]/g,(_,n)=>cite(Number(n))))];
  for(const [i,f] of s.findings.entries()){
    const {refs}=story.sections[i];
    const citations=refs.map(cite).join(' ');
    if(s.slug===power){
      blocks.push({id:f.id,h:f.title[lang]},...f.body.map((p,j)=>p[lang]+(j===f.body.length-1&&citations?' '+citations:'')));
      if(i===1) blocks.push({slot:'observations'});
      if(i===4) blocks.push({slot:'counterpoint'}, {slot:'experiment'});
      if(i===4) blocks.push(zh?
      '代入美国报告的 4.52，甲全年在现场少耗 5,956.8 立方米，发电侧却多耗 5,939.28 立方米。两数相抵，只剩 17.52 立方米。这笔差额还不到现场节水量的千分之三。供电系数从 4.52 改成 4.54，方向就倒过来了。全国年均数能拿来验算，却不足以替一块选址拍板。':
      'At the US estimate of 4.52, switching to A saves 5,956.8 m³ on site but adds 5,939.28 m³ at generation each year. Only 17.52 m³ remains, less than three thousandths of the local saving. Move the factor from 4.52 to 4.54 and the verdict reverses. A national annual average can check the arithmetic, but cannot decide a site.');
      continue;
    }
    const title=story.sections[i].title.zh;
    const figure=cityFigures[title];
    const seats=title===seatsChapter;
    blocks.push({id:f.id,h:f.title[lang]});
    const place=Math.max(0,f.body.length-2);
    f.body.forEach((p,j)=>{
      blocks.push(p[lang]+(j===f.body.length-1&&citations?' '+citations:''));
      if(figure && j===place)blocks.push({slot:figure});
    });
    if(seats)blocks.push({slot:'counterpoint'},{slot:'experiment'});
    if(seats) blocks.push(zh?
      '只看平均数，撤中校的代价高于撤北校：前者全体学生单程合计多走 304 人公里，后者多走 188 人公里。若问最远那个孩子呢？撤中校后最远是 1.9 公里，撤北校却到了 2.2 公里。两种问法，保哪所学校的先后次序就换了。':
      'By the mean alone, closing Central is worse than closing North: 304 extra pupil-km each way against 188. Look instead at the longest journey. It reaches 1.9 km if Central closes, but 2.2 km if North closes. The order of priority reverses.');
  }
  if(s.slug===city) blocks.push(`<a href="${zh?'':'/en'}/research/liaoning-school-age/analysis/">${zh?'另读：辽宁学龄人口的情景推算':'Related analysis: school-age projections for Liaoning'} ↗</a>`);
  blocks.push({note:story.judgment[lang],title:zh?'我的判断':'My reading'}, {h:zh?'资料与出处':'Sources',id:'sources'},{slot:'references'});
  return {
    analysis:{title:s.title[lang],dek:s.dek[lang],date:zh?'2026 年 12 月':'December 2026',minutes:s.slug===power?8:Math.ceil(blocks.reduce((n,b)=>n+(typeof b==='string'?(zh?b.length/300:b.split(/\s+/).length/200):0),0)),blocks,notes:[]},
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
    intro:[story.method],files:[{format:'JSON',path:`/data/research/${slug}/${energy?'accounts':'cities'}.json`,title:energy?pair('水电账目及来源','Water and power accounts'):pair('四城人口端点','Population endpoints for four cities'),about:featureNotes[slug].source,fields},...(energy?[]:[{
      format:'JSON' as const,path:`/data/research/${slug}/enrolment.json`,
      title:pair('芝加哥 47 校名册、底特律与北九州','Chicago crosswalk, Detroit and Kitakyushu'),
      about:pair('学校安排与分组统计，没有学生个人记录。','School assignments and aggregates, no individual records.'),
      fields:[
        ['chicago.pairs',pair('原校、接收校列表、是否明载迁入被撤校原址、原表印刷页码。','Closing school, assigned schools, explicit move into closing site, printed page.')],
        ['chicago',pair('may 和 fallCPS 是两期人数；figure4Pct、figure6Pct 是分组百分比。评分差数对依次为样本量、均差。schools 列出每所被撤校与指定接收校的利用率（%）和评级。','May and autumn counts, grouped percentages for Figures 4 and 6. Score pairs give n and mean difference. schools lists utilisation (%) and rating for each closed and receiving school.')],
        ['chicagoAfter',pair('2018 年报告图 13 的 NWEA 效应量（标准差）与显著性星级。','NWEA effects (standard deviations) and significance stars from Figure 13 of the 2018 report.')],
        ['composition',pair('2015 年报告表 1：撤校、初选 129 校与全学区学生构成（%）。','Table 1 of the 2015 report: composition of closed, first-listed and all pupils (%).')],
        ['cpsEnrolment',pair('2012—2026 年每年秋季第 20 日在校生数。','Twentieth-day enrolment each autumn, 2012–2026.')],
        ['detroit, kitakyushu',pair('按年级估计车程和距离；日本市立小学生总数及学校合并支援示例。','Estimated drives by grade; municipal primary enrolment and transport examples.')],
      ] as [string,L][],
    },{
      format:'JSON' as const,path:`/data/research/${slug}/experiment.json`,title:pair('六街三校：距离、座位与分配','Distances, seats and assignments'),
      about:pair('全部是假设，单列以免混入观测。','Hypothetical inputs and results, separate from observations.'),
      fields:[
        ['streets, schools, scenarios',pair('学生数、到各校单程公里数、学校清单与五种开校组合。','Pupils, one-way km, schools and five layouts.')],
        ['examples',pair('index 按正文顺序从 0 数，school 按北中东从 0 数。trips 含人数 n 与距离；waiting 为待安置人数，缺座时 stats 为空。','Zero-based layout and school indices in article order. Each trip has n pupils and distance. Waiting pupils have no trip; stats is null if any are unplaced.')],
      ] as [string,L][],
    }])],
    steps:energy?[
      pair('美国：用 176 × 4.52 复算发电耗水（十亿升）；报告原文为近 800，留意舍入。','US generation water: 176 × 4.52 in billion litres. The report rounds to nearly 800.'),
      pair('爱尔兰：6.969 ÷ 6.335 − 1。不可把数据中心总量等同 AI。','Ireland: 6.969 ÷ 6.335 − 1. Data-centre totals include non-AI loads.'),
      pair('示意：876 万 IT 千瓦时 ×（现场强度 + PUE × 供电强度），得升。甲乙初值（PUE，现场强度）为（1.35，0.02）、（1.20，0.70），供电强度 4。','Scenario: 8.76 million IT kWh × (site intensity + PUE × grid intensity) gives litres. Initial (PUE, site) pairs: (1.35, 0.02), (1.20, 0.70); grid: 4.'),
    ]:[
      pair('芝加哥：展开接收校数组后按校名去重，逐行统计明确迁入原址者；秋季回流减去另校人数，分别除以两期总人数。','Chicago: flatten and deduplicate receiving names; count explicit moves by row. Subtract other CPS enrolment from autumn returners and divide separately by the May and autumn totals.'),
      pair('先查 note，按城市分别计算 after / before − 1。','Check the definition in note and calculate after / before − 1 by city.'),
      pair('复合年率为 (after / before)^(1 / (end − start)) − 1。固定总成本假设下人均负担变化为 before / after − 1。','Annualised change: (after / before)^(1 / (end − start)) − 1. Per-user change under constant fixed costs: before / after − 1.'),
      pair('学校示意的学生数和距离表附在正文实验中。每条街选开放学校的最小距离，按学生数加权求均值。各校人数超过假设容量的部分求和，是无法就近入学的人数下限。','Pupil counts and assumed distances are in the article. Take the minimum over open schools for each street, then weight by pupils. Sum positive school-level excesses over assumed capacity to bound how many cannot attend the nearest school.'),
      pair('整数分配，允许拆街。先最多安置，再最小化总人公里（total）；若选 longest 且全员可安置，依次试各单程距离为上限，到首次可行再求最小总量。等价排法可能不唯一。','Allow split streets, integer pupils. Maximise placements then minimise pupil-km (total). For longest with adequate seats, test increasing distance caps and minimise total under the first feasible one. Ties are possible.'),
    ],left:[story.limits],version:energy?pair('2026 年 12 月 · 第一版','December 2026 · First edition'):pair('2026 年 12 月 · 第二版','December 2026 · Second edition'),
    bibtex:`@misc{lee2026${energy?'water':'cities'},\n  author = {Lee, Dongxu},\n  title = {${story.title.en}},\n  year = {2026},\n  url = {https://20240610ldx-hub.github.io/en/research/${slug}/}\n}`,
  };
}
export const featureDownloads={ [power]:download(power), [city]:download(city) };
