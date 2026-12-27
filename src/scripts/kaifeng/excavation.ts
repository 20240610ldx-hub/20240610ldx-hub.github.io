/** T1: local burial depths, not heights on a common datum. */
export function initDig(root: HTMLElement) {
  const face = root.querySelector<HTMLElement>('[data-face]')!;
  const range = root.querySelector<HTMLInputElement>('input[type=range]')!;
  const output = root.querySelector<HTMLOutputElement>('[data-out]')!;
  const sites = [...root.querySelectorAll<HTMLElement>('[data-site]')];
  const stops = [...root.querySelectorAll<HTMLButtonElement>('[data-stop]')];
  const pins = [...root.querySelectorAll<HTMLButtonElement>('.pin')];
  const max = Number(range.max);
  function read() {
    const d = range.valueAsNumber;
    face.style.setProperty('--read', `${100*d/max}%`);
    let n = 0;
    for (const site of sites) {
      const first = Number(site.dataset.site);
      site.style.setProperty('--reading', `${100*d/first}%`);
      site.toggleAttribute('data-hit', d >= first);
      if (d >= first) n++;
    }
    const phase = String(n);
    if (phase !== root.dataset.phase) root.dataset.phase = phase;
    for (const b of stops) b.setAttribute('aria-pressed', String(Number(b.dataset.stop) === d));
    output.value = `${d} ${root.dataset.lang === 'zh' ? '米' : 'm'}`;
    range.setAttribute('aria-valuetext', output.value);
  }
  for (const stop of stops) stop.addEventListener('click', () => {
    range.value = stop.dataset.stop!;
    read();
  });
  range.addEventListener('input', read);
  function show(active?: HTMLButtonElement) {
    for (const pin of pins) pin.setAttribute('aria-expanded', String(pin === active));
  }
  let pinned: HTMLButtonElement | undefined;
  function dismiss() {
    pinned = undefined;
    show();
  }
  for (const pin of pins) {
    pin.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(pin); });
    pin.addEventListener('pointerleave', () => show(pinned));
    pin.addEventListener('focus', () => { if (pin.matches(':focus-visible')) show(pin); });
    pin.addEventListener('blur', dismiss);
    pin.addEventListener('click', () => {
      pinned = pinned === pin ? undefined : pin;
      show(pinned);
    });
  }
  document.addEventListener('pointerdown', e => { if (!(e.target as Element).closest('[data-dig] .pin')) dismiss(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') dismiss(); });
  const move = (e: PointerEvent) => {
    if (!face.hasPointerCapture(e.pointerId)) return;
    const rect = face.getBoundingClientRect();
    range.valueAsNumber = Math.round(max*(e.clientY-rect.top)/rect.height*10)/10;
    read();
  };
  face.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || !e.isPrimary || e.button !== 0 || (e.target as Element).closest('button')) return;
    face.setPointerCapture(e.pointerId);
    move(e);
  });
  face.addEventListener('pointermove', move);
  read();
  root.setAttribute('data-ready','');
}
