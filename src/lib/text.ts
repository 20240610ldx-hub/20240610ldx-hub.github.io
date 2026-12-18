/**
 * Chinese display lines may only break between phrases (after 、，。—— etc.), never inside a
 * word like 来源. Wrap each phrase in an inline-block span. Latin text passes through whole.
 */
export const phrases = (text: string) => text.match(/[^、，。；：！？]+?(?:[、，。；：！？]|——|$)/g) ?? [text];
