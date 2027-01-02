/** Site identity. Only what the owner has agreed to publish (see private/content-strategy.md). */
export const site = {
  /** Header wordmark; it collapses on scroll to the seal (the first letter of each word). */
  wordmark: "DONGXU LEE",
  name: { zh: "Dongxu Lee", en: "Dongxu Lee" },
  city: { zh: "武汉", en: "Wuhan" },
  /** Public contact address chosen by the owner (2026-12-18). Empty hides it everywhere. */
  email: "20240610ldx@gmail.com",
  github: "https://github.com/20240610ldx-hub",
  /** ICP filing number shown in the footer once approved (e.g. "鄂ICP备XXXXXXXX号-1"). Empty hides it. */
  icp: "",
} as const;
