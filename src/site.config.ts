/** Site identity. Only what the owner has agreed to publish (see private/content-strategy.md). */
export const site = {
  wordmark: "LDX",
  name: { zh: "Lee Dongxu", en: "Lee Dongxu" },
  city: { zh: "武汉", en: "Wuhan" },
  /** Left empty until the owner chooses a public address; the footer hides it while empty. */
  email: "",
  github: "https://github.com/20240610ldx-hub",
} as const;
