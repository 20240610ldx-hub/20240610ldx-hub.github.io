---
title: What’s hard about turning someone’s judgment into a tool
description: A retrospective on the Mind Distill Factory. After twenty-odd thinker Skills, its most valuable output was a loop that turns every defect into a rule.
date: 2026-12-18
category: Retrospective
cover: distilled
tone: cactus
coverLabel: Three paper pages tumbling into an ink funnel, one paper-coloured drop falling from the spout
---

At the end of April 2026 I started on something that sounds a little presumptuous: turning the way people like Su Shi and Zhang Juzheng made judgments into tools for daily work. Hand one a real problem, and it should take it apart, weigh it and reach a judgment the way that person would.

A few months later the Mind Distill Factory had produced more than twenty Skills. Looking back, what lasted was a loop that failures forced into existence: every class of defect is traced to the clause that failed, rewritten as a rule and fed back into the template, so each new figure starts higher than the last. This retrospective is about that loop.

## Three boundaries

Before building anything, I drew three lines. It isn't a library of mental models. Munger's checklist is not Sun Tzu's war-council reckoning; I wanted judgment specific to one person. It isn't role-play — sounding like someone is easy; I wanted an executable order of reasoning, so every decision framework is a chain of yes/no gates, each narrowing the space. And it isn't a text-analysis report — the output has to be a `SKILL.md` you can install and use again and again.

In one line: it is a **verifiable** pipeline from raw sources to evidence, to frameworks, to a Skill, to release, with a deterministic validation script standing between every pair of stages.

## Hard part one: evidence is harder than style

Getting a model to write sentences that sound like Su Shi is not hard. Making every sentence stand on something is. The factory has one hard rule: no principle without a specific source makes it into a Skill. Sources are graded, too — primary PDFs the user provides and verified publications count as high confidence; web-only sources top out at medium; anything filled in from a model's memory also tops out at medium and must be marked as such.

Every figure also gets a **misattribution watch list**. Many of Zhang Juzheng's “famous lines” come from a novel and a TV series. Marcus Aurelius has a crop of lines from the film *Gladiator* and outright fakes. A good share of Hamilton quotes are lyrics from the musical. Review checks each one by name.

The size of the material forced the architecture to change. The first case had about 330,000 characters of sources and could be handled whole. Zhang Juzheng came with 24 MB — about 3.3 million tokens — which no context window can hold. Collection grew into a three-layer pipeline: an indexer splits the corpus into shards of 20,000–35,000 tokens, parallel workers each read one shard and extract candidates with page-level citations, and a reducer deduplicates them down to thirty to sixty. The rule that mattered most: **however it is sharded inside, what goes downstream is always a single file**. The next stage never sees that complexity, so the sharding or the worker model can change without touching anything else.

One more layer is easy to miss. A Skill speaks in the first person, and “I said…” is harder to doubt than “he said…”. Every step up in immersion needs a thicker factual guardrail.

## Hard part two: a document that passes is not behaviour that passes

The first case to go all the way through the pipeline was Mao Zedong. Its Skill scored 4.35 out of 5 in static review, and every item genuinely passed. Twelve rounds of real conversation then exposed eight classes of defect: numbered lists it couldn't stop making; a closing slogan repeated in six answers out of eight; a hidden structural template; answer length out of step with the question; advice always pitched at the same level; boundary rules that fired some of the time; occasional slips out of the first person; and the surrounding environment's style leaking into the answers.

The score wasn't wrong; the review was looking at the wrong thing. Static review checks what the document says. The defects happen in what the model does after reading it — and between the two lie the model's attention and its default habits. Only real conversations can measure that gap.

To fix them, I broke “the rule is written but the model ignores it” into five root causes, each with a standard fix:

| Root cause | Example | Fix |
|---|---|---|
| Too abstract | “Don't use lists” — without saying what to use instead | Give at least five positive alternatives |
| Not quantified | “Don't repeat quotations” — how often is repeating? | Hard numbers: the same line at most once per conversation |
| Rules in conflict | “Match the question's depth” vs “show the whole framework” | Write the priority into the rule |
| Attention decay | The rule appears once in a long document | State it in both related sections |
| Negative instruction | “Don't do X” is obeyed less than “do Y” | Rewrite it as “do Y” |

All five point the same way: **turn advice into concrete actions the model can carry out without having to reason about them**.

## Hard part three: who decides whether it sounds like them

One lesson changed how I think about review. A cheaper model, reviewing a Skill, reported two “problems”. I sent them off to be fixed — and found afterwards that neither existed. The fix had sanded down a vivid example. Since then the factory has a trust order: **script assertions over review by a stronger model, over review by a model of the same tier, over a model's report on itself**. A model's review is a lead, not a verdict; the verdict belongs to whatever a script can reproduce.

Reviewers also mistake deliberate choices for defects. Marcus Aurelius was simply not funny, so “thin on humour” is not a problem. The fix was to **declare intent up front**: these traits are intentional.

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

## Engineering amplifies; the humanities are the signal

By the end I was clearer about what no pipeline can replace. First, an ear: the eight dimensions of expression, which particles to use, which sentence “doesn't sound like him” — all of that assumes the designer can hear it, and that only comes from reading the originals. Second, a sense of proportion about boundaries: what to discuss, what to handle carefully, what never to say on someone's behalf, where “constructive” ends and “whitewashing” begins — there is no technical answer to where those lines sit. Third, historical judgment: whom to distil, which version of the sources to trust, and which controversies must go into a figure's blind spots. That sets the ceiling of the product.

What the pipeline does is compile a precise sense of a person into rules a machine can follow, losing as little as possible on the way.

## Not done yet

With twenty-odd Skills installed at once, I have not yet measured whether the right one triggers: ask about “analysing contradictions”, and it is unclear who should answer. There is no written standard for who may be distilled; it is still decided case by case. And the rules, the labelling and the final calls all come from one person, with no second annotator. Those three gaps are the next defects waiting for the loop.

The factory's code is public on [GitHub](https://github.com/20240610ldx-hub/Mind-Distill-Factory).
