/** The larger figures of the hour-of-birth report keep their numbers out of the page: one file a figure and a
 *  language, fetched as the reader comes near it (scripts/birth/figures.ts). */
import type { APIRoute } from "astro";
import { FETCHED } from "../../../../data/forms/birth-figures";

const LANGS = ["zh", "en"] as const;

export const getStaticPaths = () =>
  Object.keys(FETCHED).flatMap((kind) => LANGS.map((lang) => ({ params: { figure: `${kind}-${lang}` }, props: { kind, lang } })));

export const GET: APIRoute<{ kind: string; lang: (typeof LANGS)[number] }> = ({ props }) =>
  Response.json({ lang: props.lang, d: FETCHED[props.kind](props.lang) });
