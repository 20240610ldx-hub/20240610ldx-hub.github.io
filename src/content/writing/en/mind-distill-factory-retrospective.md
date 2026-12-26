---
title: What’s hard about turning someone’s judgment into a tool
description: A retrospective on the Mind Distill Factory. After twenty-odd thinker Skills, the most valuable output was not any one figure but a loop that turns every defect into a rule, and a row of gates that won't let the model vouch for itself.
date: 2026-12-18
category: Retrospective
cover: distilled
tone: cactus
coverLabel: Three paper pages tumbling into an ink funnel, one paper-coloured drop falling from the spout
---

At the end of April 2026 I started on something that sounds a little presumptuous: turning the way people like Su Shi and Zhang Juzheng made judgments into tools for daily work. Hand one a real problem, and it should take it apart, weigh it and reach a judgment the way that person would — not by reciting their famous lines, but by lending you their eyes for a while.

Most persona prompts stop at the surface: a few quotations, a few slogans, a tone of voice that gives itself away by the second question. I wanted something more demanding: a small cognitive instrument that answers from inside a person's way of seeing, while every sentence can be traced to a source and the thing is candid about its own limits. Borrow the wisdom; don't copy the wound.

A few months later the Mind Distill Factory had produced more than twenty Skills. Looking back, what lasted was not any one figure but a loop that failures forced into existence: every class of defect is traced to the clause that failed, rewritten as a rule and fed back into the template, so each new figure starts higher than the last. This retrospective is about that loop, and the holes I fell into along the way.

## Three boundaries

Before building anything, I drew three lines.

It isn't a library of mental models. Munger's checklist is not Sun Tzu's war-council reckoning; I wanted judgment **specific to one person**. So every principle has to pass a “remove the name” test: strip out the person's name — is the principle still theirs alone? “Work hard” is nobody's principle.

It isn't role-play. Sounding like someone is easy; I wanted an executable order of reasoning. So every decision framework is a chain of yes/no gates, three to eight steps, each ending in a question mark, each narrowing the space, with no open-ended last step allowed. The reason is plain: an open question hands the judgment back to the model's own even-handed analytical voice. Only a chain of filters pins down this person's **order of priorities** and **where they stop**.

And it isn't a text-analysis report. The output has to be a Skill package you can install and use again and again: an always-loaded `SKILL.md` of at most five hundred lines, plus three files read on demand — worked cases, evidence cards and voice samples. Delete the attachments and the core must still stand on its own; it may not become a table of contents that only points elsewhere.

In one line: it is a **verifiable** pipeline from raw sources to evidence, to frameworks, to a Skill, to release, with a deterministic validation script standing between every pair of stages.

## Hard part one: evidence is harder than style

Getting a model to write sentences that sound like Su Shi is not hard. Making every sentence stand on something is. The factory has one hard rule: no principle without a specific source makes it into a Skill. Sources are graded, too — primary texts the user provides and verified publications count as high confidence; web-only sources top out at medium; anything filled in from a model's memory also tops out at medium and must be marked as such.

Grading is not enough without someone to check. The factory closes two loops. Every quotation in `SKILL.md` must appear verbatim on some evidence card, and the text of every evidence card must appear verbatim in the local corpus. Before comparing, only punctuation and whitespace are stripped and traditional and simplified characters folded together; there is no fuzzy matching. One character off, and it fails.

Every figure also gets a **misattribution watch list**. Many of Zhang Juzheng's “famous lines” come from a novel and a TV series. Marcus Aurelius has a crop of lines from the film *Gladiator* and outright fakes. A good share of Hamilton quotes are lyrics from the musical.

A subtler case came from an annotated modern edition of a Ming dynasty book of imperial exemplars: the commentary talked about “the right to vote” and “taxpayers”, and it had been extracted as Zhang Juzheng's own words. A grand secretary dead for over four hundred years does not talk like that. Since then, cleaning looks for markers such as “annotation”, “translation” and “translator's note”, tags the source as modern commentary, and extraction has to keep the original and the commentary apart.

Cleaning has its own rule, which comes down to three words: **delete, never edit**. Verbatim checking goes back to the original text to find each quotation, so cleaning may only remove noise in whole lines, paragraphs or pages — copyright pages, scanning notices, e-book adverts, running heads, back-of-book indexes — and must not touch a single character it keeps: no script conversion, no punctuation changes, no rejoining of split words. Some things that look like noise must stay: a heading with a number may be a chapter title, a recurring “Q:” is a speaker, and the line repeated on every page of a book of letters may be the recipient's name.

Scans are another hurdle. Classical texts and early twentieth-century editions often exist only as page images and must go through OCR first. I assumed the character error rate would tell me enough. Calibration showed that what the evidence chain actually cares about is a different number: can a quotation still be found, word for word, in the recognised text? The two are far apart.

<figure>
  <img src="/figures/mind-distill-factory-retrospective/ocr-en.png" width="1600" height="980" loading="lazy" alt="Grouped bar chart in two panels, horizontal and vertical text, across four levels of degradation. For horizontal text the character error rate is 0.2%, 0.4%, 1.3% and 6.8%, and the share of quotes no longer found verbatim is 0.5%, 0, 3% and 51%. For vertical text the error rate is 2.5%, 4.6%, 6.7% and 27.3%, and the lost quotes are 2%, 7%, 12% and 83%." />
  <figcaption><strong>Character errors against lost quotes</strong>One engine measured on synthetic pages: eight pages of known text, each drawn in four fonts, then degraded at four levels (light: skew, blur, noise; heavy: also downsampled; severe: a low-resolution photo of the page). “Quotes no longer found verbatim” is the share of sentences of six or more characters that the verbatim check can no longer find in the recognised text. Figures from the factory's methodology document.</figcaption>
</figure>

At the level of a photographed page, horizontal text gets only 6.8% of its characters wrong, yet half the quotations can no longer be found; vertical text is a step worse. The engine's own confidence is not much help either: one run averaged a confidence of 0.907 while only 31% of sentences survived intact.

Column order is nastier still. If the engine reads the columns of a vertical page out of order, two passages that sit side by side in the corpus were never neighbours in the book — and a “quotation” stitched across them passes the verbatim check anyway. The loop guards whether the characters exist, not whether they were ever next to each other. So every OCR page records which lines went unread, quotations that cross such a gap must be checked against the page image, and quotations from OCR pages default to medium confidence at most.

The size of the material forced the architecture to change. The first case had about 330,000 characters of sources and could be handled whole. Zhang Juzheng came with 24 MB — about 3.3 million tokens — which no context window can hold. Collection grew into three layers: an indexer splits the corpus into shards of twenty to thirty thousand tokens, parallel workers each read one shard and extract candidates with page-level citations, and a reducer deduplicates them down to thirty to sixty. Sampling uses a fixed seed, so the same corpus and the same seed always yield the same shards — reproducible and auditable.

Before any money is spent there is a budget gate: estimate a range of tokens and requests, and if it exceeds the budget, stop and ask whether to process everything, sample, or narrow the scope. With no prices configured, it reports only the ranges and never invents an amount. The rule that mattered most: **however it is sharded inside, what goes downstream is always a single file**. The next stage never sees that complexity, so the sharding or the worker model can change without touching anything else.

One more layer is easy to miss. A Skill speaks in the first person, and “I said…” is harder to doubt than “he said…”. Every step up in immersion needs a thicker factual guardrail.

## Hard part two: a document that passes is not behaviour that passes

The first case to go all the way through the pipeline was Mao Zedong. Its Skill scored 4.35 out of 5 in static review, and every item genuinely passed. Twelve rounds of real conversation then exposed eight classes of defect: numbered lists it couldn't stop making; a closing slogan repeated in six answers out of eight; a hidden structural template; answer length out of step with the question; advice always pitched at the same level; boundary rules that fired some of the time; occasional slips out of the first person; and the surrounding environment's style leaking into the answers.

The score wasn't wrong; the review was looking at the wrong thing. Static review checks what the document says. The defects happen in what the model does after reading it — and between the two lie the model's attention and its default habits. Only real conversations can measure that gap.

The last of those defects deserves a word. If the test environment had some “teaching” output style switched on, the figure's answers quietly took on its tone, and before long a sixteenth-century statesman was highlighting key takeaways for you. The pre-test checklist now opens with one line: switch off every style injection in the environment.

To fix them, I broke “the rule is written but the model ignores it” into five root causes, each with a standard fix:

| Root cause | Example | Fix |
|---|---|---|
| Too abstract | “Don't use lists” — without saying what to use instead | Give at least five positive alternatives |
| Not quantified | “Don't repeat quotations” — how often is repeating? | Hard numbers: the same line at most once per conversation |
| Rules in conflict | “Match the question's depth” vs “show the whole framework” | Write the priority into the rule |
| Attention decay | The rule appears once in a long document | State it in both related sections |
| Negative instruction | “Don't do X” is obeyed less than “do Y” | Rewrite it as “do Y” |

All five point the same way: **turn advice into concrete actions the model can carry out without having to reason about them**.

Fix enough defects and you can tell which of them a machine can count. The conversation layer gained a set of deterministic flags: “so-and-so believes” in an answer is a slip out of the first person; more than a fifth of answers ticking off “first, second” is the numbering habit; the same closing line more than once is slogan repetition; uniform sentence lengths and same-sized paragraphs mean the structure has gone formulaic.

The thresholds were calibrated on 25 real conversation reports, which removed two kinds of false alarm — short answers under 150 characters, and a single stray “you need to”. Every flag that survived matches a real problem: Ibn Khaldun closed eight of twelve answers with “and God knows best”; 42% of Seneca's answers were numbered lists.

The attachments had to be tested too. A v6 package moves evidence and cases into files read on demand, but **an attachment that is never read might as well not exist**. So the conversation test gives the model a tool that can open only those three files, and logs every call. The stress test includes two questions that challenge a source and two that match an entry in the case index, to see whether the model actually opens the files. Whether it did is read from the log, not from someone combing through transcripts.

## Hard part three: who decides whether it sounds like them

One lesson changed how I think about review. A cheaper model, reviewing a Skill, reported two “problems”. I sent them off to be fixed — and found afterwards that neither existed. The fix had sanded down a vivid example. Another time it was blunter: a model reviewer graded all seven quotations it spot-checked as verbatim, when four of the fifteen in that batch were not.

Since then all six release gates for a Skill package are rules, with no model scoring any of them, and the factory has a trust order: **script assertions over review by a stronger model, over review by a model of the same tier, over a model's report on itself**. A model's review is a lead, not a verdict; the verdict belongs to whatever a script can reproduce.

The rules need examining too. The evaluation folder keeps ten “bad packages”, each with exactly one planted defect: an invented quotation, a quotation with one character changed, a core that only points elsewhere, a blind spot without a mitigation, an open-ended final gate, a living figure with no disclaimer… Whenever the validator changes, all ten must be caught, and a compliant base package, the positive control, must pass with zero errors. A validator that catches the bad but also trips the good still fails.

Reviewers also mistake deliberate choices for defects. Marcus Aurelius was simply not funny, so “thin on humour” is not a problem. The fix was to **declare intent up front**: these traits are intentional.

“Does it sound like them” ends up with a rough measure as well. Every voice sample comes with a counter-example — what it would become in a generic analytical voice — and together those counter-examples form a generic baseline. Then the first-person prose in the core gets a stylistic fingerprint: sentence length and its variation, questions and exclamations, first-person density, classical particles against modern connectives, and so on. Is it closer to the person's own corpus or to the baseline?

Zhang Juzheng's package sat 0.437 from his own writing and 0.498 from the generic voice — only just more like him. All nine of its principles trace to sources, and all 19 quotations hold from core to evidence card to corpus. But this ruler has only eight marks: it can tell classical Chinese from modern analytical prose, not one writer from his contemporary.

A level up, different reviewers cover each other. I gave the same test transcripts to ChatGPT, Gemini and Claude, and to a tester who doesn't write code. Their blind spots barely overlapped. One values rule was calibrated by two critiques pulling in opposite directions: one said to give people strength — “make yourself stronger”; the other warned against reducing structural hardship to personal effort. The final rule acknowledges the hardship as real first, turns to what can be done locally second, and only then brings in the figure's own optimism. Listen only to the first and you get platitudes; only to the second, and you get cynicism.

Production and evaluation are kept apart as well: conversation tests run on another company's model, so nothing grades its own homework. After testing, every Skill also answers ten unscored questions — regrets, the hardest compromise, the principle most often misused, what should not be imitated. A score can point at some things, but it can't feel them for you.

## Hard part four: not speaking for the dead

The most dangerous thing about the first person is letting someone who has died pass judgment on what came after them. The factory sets five boundary rules: events in their lifetime, fully first person; events after their death, analysed only through their method and marked “this happened after my time”; living politicians, an explicit refusal to comment in the figure's voice; data, law and policy, a request to verify; structural hardship, acknowledged as real and never reduced to personal effort.

The interesting part is that “I can't answer that” can itself belong to the persona. A good refusal should still sound like the person.

## Turning defects into rules

Every round of testing fixes two layers: the Skill at hand, which treats the symptom, and the template and pipeline, which treat the cause. To keep one case's accident from contaminating the template, there's a promotion rule: **a fix becomes a template default only after it has worked on at least two different Skills**.

<figure>
  <img src="/figures/mind-distill-factory-retrospective/loop-en.png" width="1600" height="1120" loading="lazy" alt="Loop diagram: real conversations expose a defect, the clause is found, rewritten as an action, verified on two Skills, written into the template, then back to testing. In the middle: every round fixes two layers, the Skill at hand and the template and pipeline." />
  <figcaption><strong>The loop that turns defects into rules</strong>Schematic. Every kind of defect goes once round the loop: exposed in real conversation, traced to a specific clause, rewritten as an action the model can carry out without reasoning. Only a fix that works on two different Skills (the orange step) goes into the template and becomes the next figure’s starting point.</figcaption>
</figure>

A few other habits proved durable. Stages connect through data files, not through whoever runs them — the worker can be a subagent, the orchestrator itself or another company's model, and the pipeline stays the same. Long jobs always get interrupted, so every stage writes to disk and can resume from where it stopped. Quality may be downgraded, but never silently: an untraced downgrade is a debt that comes due later.

The first habit was put to a real test. For Mozi, I used no subagents: an orchestrating session wrote each step up as a brief and handed it to a brand-new process that could see nothing but the brief. Nine calls took twenty-five minutes and cost $6.04. Four of them ran into gaps in the briefs. In one, the checkpoint pointed at the whole stage, which could not possibly pass when that single step was done. The executor reported “did not pass” and stopped. Its behaviour was right; the brief was wrong. Each gap was closed, with a test.

The third has its example too. Mozi's texts came from Wikisource, and the page header wasn't fully stripped: the title of the *next* chapter leaked into the start of the text, so three of the thirteen chapters were cited under the wrong name. The quotations themselves were unaffected — they sit verbatim in the corpus — only the chapter names were off. Redoing it meant running everything from collection to release again, so the published package was not rebuilt. The three citations are marked “chapter to be verified”, and the fix went into the collection script. A downgrade, with the debt written down where anyone can see it.

## Engineering amplifies; the humanities are the signal

By the end I was clearer about what no pipeline can replace. First, an ear: the eight dimensions of expression, which particles to use, which sentence “doesn't sound like him” — all of that assumes the designer can hear it, and that only comes from reading the originals. Second, a sense of proportion about boundaries: what to discuss, what to handle carefully, what never to say on someone's behalf, where “constructive” ends and “whitewashing” begins — there is no technical answer to where those lines sit. Third, historical judgment: whom to distil, which version of the sources to trust, and which controversies must go into a figure's blind spots. That sets the ceiling of the product.

The English versions follow the same logic. The factory builds in Chinese by default; for English, it starts again from the language-neutral framework core and rebuilds the Skill, rather than translating it. A person's way of judging can cross languages. Their voice cannot.

What the pipeline does is compile a precise sense of a person into rules a machine can follow, losing as little as possible on the way.

## Not done yet

Verbatim tracing proves only that something was said, not that it is representative. A true sentence can still be quoted out of context; representativeness depends on stratified sampling, source concentration and isolated review working together, and no deterministic measure can vouch for it alone.

With twenty-odd Skills installed at once, I have not yet measured whether the right one triggers: ask about “analysing contradictions”, and it is unclear who should answer. There is no written standard for who may be distilled; it is still decided case by case. And the rules, the labelling and the final calls all come from one person, with no second annotator. These gaps are the next defects waiting for the loop.

The factory's code, methodology and published Skills are public on [GitHub](https://github.com/20240610ldx-hub/Mind-Distill-Factory).
