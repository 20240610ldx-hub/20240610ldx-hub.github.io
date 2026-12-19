---
title: "How a procurement intelligence system learned to tell “nothing new” from “couldn’t fetch”"
description: "Design notes from a procurement intelligence system: an empty result is a claim that needs evidence, and a monitor must report its own blind spots."
date: 2026-12-18
category: Retrospective
cover: traced-claim
tone: peach
coverLabel: "An ink-line radar sweeps over three cut-paper notices, one of them blank"
---

During an internship at an AI company, I built a public procurement intelligence system: every morning at 06:00 it read the day's public procurement and policy notices and sent the leads worth following into the messaging channel sales already used. The requirements were thorough, but one rule made me pause — when nothing matched, output “no major leads today”. The trouble is that a crashed crawler, a blocked IP and a redesigned site all look like the exact same quiet day.

Reading further, I found two more places in the spec that would fail in the same quiet way. Taken together, all three pointed to one engineering principle: **design for the failure you cannot see**.

## An empty result is a claim that needs evidence

It is easy to treat an empty list as a default that needs no explanation: nothing came back, so nothing happened. In a monitoring system, “no major leads today” is not silence — it is a heavy claim. It asserts that every public source was reached, the pages were still readable, the rules ran to completion, and genuinely nothing matched.

Without evidence behind that claim, “no new notices” and “couldn't fetch” collapse into the same sentence. For a salesperson reading a morning briefing, that is the worst kind of failure: an error gets fixed, whereas silent failure just makes the market look quiet until a project is already gone.

Splitting the system into four layers — collection, normalisation, judgment and distribution — was largely about holding that line. **Collection records “no new notices” separately from “couldn't fetch”.** Any source that goes dark is written into the daily report itself instead of passing as zero results. A monitoring system cannot only report leads or good news; it has to put its own blind spots on the table first.

## Invisible failures also sit outside the time window

Silent failure does not only happen when code breaks. It also happens when you watch the right sources too late.

The original spec watched only tender notices. On paper that looks tidy: tender documents are formal, concrete and easy to classify. Yet the rules require government buyers to publish their procurement intentions about 30 days before purchasing begins, and by the time a tender notice appears, the technical requirements are often already fixed. Watching only tenders leaves every log green while putting the team one step late to every project whose real decisions were made a month ago.

The other end of the timeline was missing as well: award results were not watched at all. Without them, there is no way to see who won in the end, or to review whether the early signals meant anything. So we stretched coverage in both directions — earlier to procurement intentions, to arrive before requirements are locked in, and later to award results, so every lead has a way to be reviewed.

<figure>
  <img src="/figures/procurement-intelligence-retrospective/window-en.png" width="1600" height="819" loading="lazy" alt="Schematic timeline: procurement intentions are published about 30 days before the tender notice, and award results after it. The original plan covered only the days around the tender notice; the revised one runs from intentions to awards." />
  <figcaption><strong>Moving the watch window</strong>Schematic. Procurement intentions must be published about 30 days before purchasing begins, while the specifications are still open; when awards are announced varies by project, so its position here is illustrative. The original plan sampled only around the tender notice; the revised one follows a project from intention to award.</figcaption>
</figure>

## When a miss and a false alarm don't cost the same

The third quiet failure lived in the judgment layer. The original spec asked for fewer, more accurate items — a reasonable instinct until you compare what the two mistakes cost.

A false positive costs a salesperson two minutes to glance at and dismiss. A miss can cost a large project. Worse, a miss is just as silent as a dead source: a filtered-out notice never appears in the morning message, and nobody knows it was ever there. Real notice titles rarely say “AI agent” outright; tighten the filter too far and the leads you drop first are often the ones that mattered most.

So we flipped judgment toward **recall: better one lead too many than one missed**. The system reads only publicly published procurement and policy notices, grades candidates with rules and a locally deployed model, writes down why each lead was graded as it was, and links back to the original notice. It does not decide what sales should pursue — it puts the reasoning and the source in front of a person, keeping those two minutes of human verification cheap and checkable.

## When to trust “nothing to report”

Looking back, all three fixes do the same thing: they stop the system from dressing up “I didn't see it” as “it isn't there”. A dark source is a collection blind spot; watching only tenders is a timing blind spot; chasing precision at the expense of recall is a filter blind spot. All three share one trait — unless the system speaks up about them, the person reading the report will never know.

The most durable lesson from building it is simple: when a machine tells you “all quiet, nothing to report”, do not relax yet. Ask where it looked, when it looked, which sources went dark and what it chose to hold back. **Only a system that can name its own blind spots is worth believing when it says there is nothing new.**
