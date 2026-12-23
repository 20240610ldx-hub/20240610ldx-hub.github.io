/** Sentences the landscape on the home page speaks with: per place, each with the page it stands on. */
export type Words = [page: number, text: string][][];

/** A link that opens the page at this very sentence and marks it (a text fragment); browsers that
 *  do not know them open the page. */
export const linkTo = (path: string, sentence: string) => `${path}#:~:text=${encodeURIComponent(sentence).replaceAll("-", "%2D")}`;
