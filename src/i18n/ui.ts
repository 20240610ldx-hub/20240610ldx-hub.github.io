export const languages = { zh: "中文", en: "English" } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = "zh";

export const ui = {
  zh: {
    "skip": "跳到正文",
    "nav.work": "作品",
    "nav.writing": "写作",
    "nav.research": "研究",
    "nav.about": "关于",
    "nav.now": "近况",
    "nav.menu": "打开菜单",
    "nav.lang": "English",
    "footer.signoff": "慢慢做，做扎实。",
    "footer.colophon": "以 Newsreader、Hanken Grotesk、思源宋体与思源黑体排印。",
    "footer.rights": "保留所有权利",
    "work.all": "全部作品",
    "work.selected": "精选作品",
    "work.archive": "档案",
    "work.back": "作品",
    "work.next": "下一个",
    "work.stage": "阶段",
    "work.period": "时间",
    "work.role": "角色",
    "work.context": "背景",
    "work.stack": "技术",
    "work.links": "链接",
    "work.access": "代码",
    "work.public": "公开",
    "work.private": "未公开",
    "work.contents": "目录",
    "work.read": "阅读",
    "writing.back": "写作",
    "writing.published": "发布",
    "writing.category": "类别",
    "writing.length": "篇幅",
    "writing.minutes": "分钟",
    "writing.other": "English",
  },
  en: {
    "skip": "Skip to main content",
    "nav.work": "Work",
    "nav.writing": "Writing",
    "nav.research": "Research",
    "nav.about": "About",
    "nav.now": "Now",
    "nav.menu": "Open menu",
    "nav.lang": "中文",
    "footer.signoff": "Make it slowly. Make it hold.",
    "footer.colophon": "Set in Newsreader, Hanken Grotesk and Noto Serif / Sans SC.",
    "footer.rights": "All rights reserved",
    "work.all": "All work",
    "work.selected": "Selected work",
    "work.archive": "Archive",
    "work.back": "Work",
    "work.next": "Next",
    "work.stage": "Stage",
    "work.period": "When",
    "work.role": "Role",
    "work.context": "Context",
    "work.stack": "Stack",
    "work.links": "Links",
    "work.access": "Code",
    "work.public": "Public",
    "work.private": "Not public",
    "work.contents": "Contents",
    "work.read": "Read",
    "writing.back": "Writing",
    "writing.published": "Published",
    "writing.category": "Category",
    "writing.length": "Length",
    "writing.minutes": "min read",
    "writing.other": "中文",
  },
} as const;

export type UIKey = keyof (typeof ui)["zh"];

export function langFromUrl(url: URL): Lang {
  const [, first] = url.pathname.split("/");
  return first === "en" ? "en" : "zh";
}

export function t(lang: Lang) {
  return (key: UIKey) => ui[lang][key] ?? ui[defaultLang][key];
}

/** Prefix a site path for the given language ("/work" -> "/en/work"). */
export function localize(path: string, lang: Lang) {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return lang === defaultLang ? clean : `/en${clean === "/" ? "/" : clean}`;
}

/** The same page in the other language. */
export function alternate(url: URL): { lang: Lang; href: string } {
  const lang = langFromUrl(url);
  const bare = lang === "en" ? url.pathname.replace(/^\/en(?=\/|$)/, "") || "/" : url.pathname;
  const other: Lang = lang === "zh" ? "en" : "zh";
  // the 404 page exists once, in Chinese: its "other language" is the other home page
  if (/^\/404(?:\/|\.html)?$/.test(bare)) return { lang: other, href: localize("/", other) };
  return { lang: other, href: localize(bare, other) };
}
