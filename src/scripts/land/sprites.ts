/**
 * The small things of the landscape, put together by hand out of signs. A space lets what is behind
 * show through; "·" is part of the thing but empty. The second list, where there is one, says in what
 * ink each sign is written (INK): "." keeps the thing's own.
 */
export interface Thing {
  rows: string[];
  inks?: string[];
}
/** the inks, by letter; their colours for each hour are in stage.ts */
export const INK: Record<string, number> = { i: 0, f: 1, l: 2, w: 3, r: 4, s: 5, p: 6, b: 7, g: 8, n: 9, o: 10, h: 11, t: 12, y: 13 };

const art = (s: string) => s.replace(/^\n|\n\s*$/g, "").split("\n");

export const CITY: Thing = {
  rows: art(`
              |
              A
        _    |:|   __
   __  |:|_  |:|  |::|  _
  |::|_|:|:|_|:|__|::|_|:|__
 _|::|:|:|:|:|:|::|::|:|:|::|_`),
};
/** one arch, set side by side as often as the valley is wide */
export const ARCH = art(`
========
|·.--.·|
|/····\\|
||    ||
||    ||
::    ::
'      '`);
export const TRAIN: Thing = { rows: ["[o·o·o]-[o·o·o]-[o·o·o>"], inks: [".l.l.l...l.l.l...l.l.l."] };

/** sixteen windows, one for each person interviewed */
export const HOUSE: Thing = {
  rows: art(`
  ____________________________
 /___________________________/\\
 |·[]·[]·[]·[]·[]·[]·[]·[]·|··|
 |·························|··|
 |·[]·[]·[]·[]·[]·[]·[]·[]·|··|
 |___________|_|___________|__|`),
};
export const windowAt = (k: number): [x: number, y: number] => [3 + (k % 8) * 3, k < 8 ? 2 : 4];

export const STONES: Thing = {
  rows: art(`
 .--.
 |==|  .--.
 |==|  |==|  .--.
 |==|  |==|  |==|
_|__|__|__|__|__|_`),
};
/** a boat folded out of a sheet, a lantern at either end */
export const BOAT: Thing = {
  rows: art(`
         /\\
        /··\\
  *____/·__·\\____*
  \\·············/
   \\___________/`),
  inks: ["", "", "  l              l"],
};
export const BOAT_SMALL: Thing = {
  rows: art(`
     /\\
 *__/··\\__*
 \\_______/`),
  inks: ["", " l        l"],
};
export const CRANE = [["\\", "·", "/"], ["-", "v", "-"], ["/", "^", "\\"], ["-", "v", "-"]].map((f) => f.join("").replace("·", "v"));
export const CAT = { asleep: "=(-.-)=~", awake: "=(o.o)=/", blink: "=(-.-)=/" };
/** my seal, flown as a kite */
export const KITE = ["·DL·", "····", " ~"];
