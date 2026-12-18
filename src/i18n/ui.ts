export const languages = { zh: "中文", en: "English" } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = "zh";

export const ui = {
  zh: {
    "skip": "跳到正文",
    "nav.work": "作品",
    "nav.writing": "写作",
    "nav.about": "关于",
    "nav.now": "近况",
    "nav.menu": "打开菜单",
    "nav.lang": "English",
    "footer.signoff": "慢慢做，做扎实。",
    "footer.colophon": "以 Newsreader、Hanken Grotesk、思源宋体与思源黑体排印。",
    "footer.rights": "保留所有权利",
  },
  en: {
    "skip": "Skip to main content",
    "nav.work": "Work",
    "nav.writing": "Writing",
    "nav.about": "About",
    "nav.now": "Now",
    "nav.menu": "Open menu",
    "nav.lang": "中文",
    "footer.signoff": "Make it slowly. Make it hold.",
    "footer.colophon": "Set in Newsreader, Hanken Grotesk and Noto Serif / Sans SC.",
    "footer.rights": "All rights reserved",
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
  return { lang: other, href: localize(bare, other) };
}
