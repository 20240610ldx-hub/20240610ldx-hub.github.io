import { STUDIES, studyPagePath, hasPage, type Study, type L } from './research';
import { recordNotes } from './record-notes';
import { featureNotes } from './studies/city-measures';
import { waterNote } from './studies/water-account';

export const kinds = {
  fact: { zh: '事实与记录', en: 'Record' },
  estimate: { zh: '计算与推断', en: 'Estimate' },
  scenario: { zh: '情景假设', en: 'Scenario' },
  judgment: { zh: '作者判断', en: 'Interpretation' },
};
export type Kind = keyof typeof kinds;
export interface Note {
  source: L;
  method: L;
  evidence: Partial<Record<Kind, L>>;
}
export const notes: Record<string, Note> = { ...recordNotes, ...featureNotes, 'ai-water-energy': waterNote };
export const issue = ['urban-agriculture-cooling','ai-water-energy','shrinking-cities'];
export const entries = (s: Study) => {
  const n = notes[s.slug];
  if (!n || !n.source || !n.method) throw new Error(`Missing evidence: ${s.slug}`);
  return (Object.keys(kinds) as Kind[]).flatMap(k => n.evidence[k] ? [{k, text: n.evidence[k]!}] : []);
};
export const paths = (s: Study) => [
  {path: studyPagePath(s.slug, 'overview'), title: {zh:'读原文',en:'Read study'}},
  ...(hasPage(s,'analysis') ? [{path: studyPagePath(s.slug,'analysis'),title:{zh:'完整分析',en:'Analysis'}}] : []),
  ...(hasPage(s,'explore') ? [{path: studyPagePath(s.slug,'explore'),title:{zh:'探索数据',en:'Explore'}}] : []),
  ...(hasPage(s,'download') ? [{path: studyPagePath(s.slug,'download'),title:{zh:'下载与复核',en:'Data & methods'}}] : []),
];
export const archive = () => STUDIES.map(s => ({slug:s.slug, date:s.date, title:s.title, field:s.topic, ...notes[s.slug], limits:s.caveat, links: paths(s).map(p => p.path)}));
