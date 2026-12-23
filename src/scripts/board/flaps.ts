/**
 * A split flap that turns: a leaf hinged on the middle line falls from the upper half to the lower
 * one, gathering speed as it goes, knocks and settles. A digit passes through the digits between
 * (four at most); a word card falls once. A flap asked for something new while it is turning goes on
 * to that when the leaf it is on has landed.
 */
const ORDER = " 0123456789";
const face = (v: string) => {
  const [a, b] = v.split("|");
  return b ? `<em>${a}</em>${b}` : a;
};
const HALVES = ["u", "d"] as const;

export class Flap {
  private cur: string;
  private tone: string;
  private want: string;
  private wantTone: string;
  private turning = false;
  private timer = 0;
  private u: HTMLElement;
  private d: HTMLElement;
  private leaf?: HTMLElement;
  private shade?: HTMLElement;
  private wide: boolean;

  constructor(private el: HTMLElement) {
    [this.u, this.d] = Array.from(el.children) as HTMLElement[];
    this.cur = this.want = el.dataset.v ?? "";
    this.tone = this.wantTone = el.dataset.c ?? "";
    this.wide = el.classList.contains("wide");
  }

  /** turn to a face after `wait` ms; at once, without turning, when `still` */
  to(v: string, tone = "", wait = 0, still = false) {
    if (v === this.want && tone === this.wantTone && !still) return;
    [this.want, this.wantTone] = [v, tone];
    clearTimeout(this.timer);
    if (still) {
      if (this.turning) return; // the leaf in the air lands on the wanted face
      return this.rest(v, tone);
    }
    if (!this.turning) this.timer = window.setTimeout(() => this.next(), wait);
  }
  private put(b: HTMLElement, v: string, tone: string) {
    (b.firstElementChild as HTMLElement).innerHTML = face(v);
    if (tone) b.dataset.c = tone;
    else delete b.dataset.c;
  }
  private rest(v: string, tone: string) {
    this.put(this.u, v, tone);
    this.put(this.d, v, tone);
    [this.cur, this.tone] = [v, tone];
  }
  private next() {
    const { cur, want } = this;
    if (cur === want && this.tone === this.wantTone) return void (this.turning = false);
    let to = want;
    if (!this.wide && ORDER.includes(cur) && ORDER.includes(want)) {
      const a = ORDER.indexOf(cur || " "), b = ORDER.indexOf(want || " "), left = (b - a + ORDER.length) % ORDER.length;
      to = ORDER[(left > 4 ? b - 3 + ORDER.length : a + 1) % ORDER.length];
      if (to === " " && want === "") to = "";
    }
    this.fall(to, this.wantTone, to === want);
  }
  private fall(v: string, tone: string, last: boolean) {
    this.turning = true;
    if (!this.leaf) {
      this.leaf = document.createElement("span");
      this.leaf.className = "leaf";
      this.leaf.innerHTML = HALVES.map((h) => `<b class="${h}"><i></i></b>`).join("");
      this.shade = document.createElement("span");
      this.shade.className = "shade";
    }
    const { leaf } = this, shade = this.shade as HTMLElement;
    const [front, back] = Array.from(leaf.children) as HTMLElement[];
    this.put(front, this.cur, this.tone);
    this.put(back, v, tone);
    this.put(this.u, v, tone);
    this.el.append(shade, leaf);
    const ms = last ? (this.wide ? 430 : 330) : 88;
    // it starts slowly, is fastest when it lands, then lifts a little and drops back
    const land = last ? 0.66 : 1;
    const drop = { transform: "rotateX(0deg)", easing: "cubic-bezier(0.5, 0, 0.88, 0.5)" };
    const a = leaf.animate(
      last
        ? [drop, { transform: "rotateX(-180deg)", offset: land, easing: "cubic-bezier(0.1, 0.6, 0.5, 1)" }, { transform: "rotateX(-168deg)", offset: 0.8, easing: "cubic-bezier(0.5, 0, 0.9, 0.5)" }, { transform: "rotateX(-180deg)", offset: 0.93 }, { transform: "rotateX(-180deg)" }]
        : [drop, { transform: "rotateX(-180deg)" }],
      { duration: ms },
    );
    if (last) shade.animate([{ opacity: 0 }, { opacity: 0.62, offset: land * 0.62 }, { opacity: 0, offset: land }, { opacity: 0 }], { duration: ms });
    a.onfinish = () => {
      this.put(this.d, v, tone);
      [this.cur, this.tone] = [v, tone];
      leaf.remove();
      shade.remove();
      this.next();
    };
  }
}
