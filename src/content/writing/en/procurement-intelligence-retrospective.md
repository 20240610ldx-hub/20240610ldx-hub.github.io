---
title: "How a procurement intelligence system learned to tell “nothing new” from “couldn’t fetch”"
description: "Design notes from a procurement intelligence system: an empty result is a claim that needs evidence, and a monitor earns the right to say “nothing” only after it has named its blind spots."
date: 2026-12-18
category: Retrospective
cover: traced-claim
tone: peach
coverLabel: "An ink-line radar sweeps over three cut-paper notices, one of them blank"
---

During an internship at an AI company, I was handed the job of building a public procurement intelligence system. The brief sounded simple enough: every morning at six, read through the procurement and policy notices published the day before, pick out the ones worth chasing, and post them to the channel the sales team checked every day.

The requirements document was thorough, but one rule stopped me: when nothing matched, the system should say “no major leads today”. The sentence itself is harmless. The trouble is that it sounds too much like the truth. A crashed crawler, a banned IP and a quietly redesigned website all arrive at six in the morning as the very same “no major leads today”. The reader cannot tell them apart, and the writer may not know either.

Reading on, I found two more designs of the same kind. Put side by side, the three say one thing: **the most dangerous failure in a system is the one it will not tell you about.** I will take them one at a time, and then describe how, if I built it again, I would gather all the fixes into a single object.

## An empty result is a claim that needs evidence

Most people do not question an empty list: nothing came back, so nothing happened. In a monitoring system, though, “no major leads today” is not silence at all. It is a weighty claim, and it vouches for four things at once: every source was reached, no page changed its structure, every rule ran to the end, and genuinely nothing matched. Remove any one of the four and the sentence no longer stands.

The nastiest case is a source that hands you an empty result in perfect order. The first notice API we connected had a proper format for “nothing”: status success, an empty list, a total of zero. Send it a malformed query and it returns exactly the same thing. HTTP 200, zero records — indistinguishable from a day with no new notices. The engineering rules later put this first among their iron laws, under the name *no silent failure*, and laid down a few rules:

- Every fetch writes a run record: which source, how long it took, the HTTP status, how many items were parsed, and any error;
- A parser that returns zero items alongside HTTP 200 is treated as suspicious and raises an alert;
- Each source has its page structure fingerprinted first; if the key nodes are gone, that raises an alert instead of quietly degrading into an empty result;
- No code may contain logic of the form “if there is no data, print *no leads today*”.

The last rule was not only on paper. A handful of tests stand guard over the words “no leads today”. If the day has any A- or B-grade verdicts, the report may not contain them. Only when grading actually ran and genuinely produced no A or B may the report say “no A/B leads today”, and even then it must add that the C-grade and needs-review items have been stored. When I later wrote the summary line for policy notices, I deliberately worded it around that phrase, so as not to trip a sentry I had posted myself.

So the first line of the daily report became a ledger. It lists how many items came from each source; a source with zero gets “⚠0”, and one with no run record that day gets “⚠ no record”. At the end come the total and the count of new items, always side by side — a lesson learned the hard way. One Monday the APIs returned 1,668 items, of which only eight were new: government sites publish little at weekends, and most of what came back was old. Report “1,668 items” above a list with no matches, and anyone would assume the system was broken. Write “8 new” beside it, and the matter explains itself.

If every source comes back with zero, the report gets an extra line at the top: “⚠ collection failure; today's numbers cannot be trusted”. A fetch count of zero is not good news. It is an incident.

The same goes for delivery. “Didn't send” and “had nothing to send” must be kept apart: a failed message is logged, raises an alert, and is retried in place on the next round; only a confirmed delivery counts as sent. The push message itself is only a notification; the list page is the product. Every message lands on the system's own page as well, where the whole picture and the original notice can be found.

Of course, a correction can overshoot. The rules once also said that any source with two consecutive days of zero items should raise its own alert. Soon after launch, the alarm would not stop ringing. Some government sections publish in batches and update once or twice a week; some official feeds had long since stopped publishing, yet their pages still parsed fine. Their zeros were the rhythm upstream, not a fault in the pipeline. So the health check learned to tell the difference: for these slow sources, a run of zero new items no longer raises an alarm, and real faults are still caught by run records, HTTP status and parse counts. **A quiet source is not necessarily broken; but a broken source must always be made to speak.**

There is one more common road to “couldn't fetch”: being banned. Government sites that get hammered will block IPs. One procurement site runs script-based risk control, and a single bare request was enough to get the outgoing IP banned on the spot — the home broadband and a phone hotspot were each banned once.

The rules after that: that site is visited only through a real browser; polling runs only between 07:00 and 22:00, at least fifteen minutes apart, with no more than two concurrent requests per source and at least a second between requests; and every original page and attachment is stored as fetched and never thrown away. Parsing rules will change, and keeping the originals is what lets you re-run history. Politeness here is not a moral posture but risk control: one ban, and every “nothing today” for the next few days is false.

## Invisible failures also sit outside the time window

Silent failure does not only happen when code breaks. It also happens when you watch the right sources too late.

The original spec watched only tender notices. On paper that looks sensible: tender notices are formal, specific and easy to classify. But the rules require government buyers to publish their procurement intentions about 30 days before purchasing begins, and by the time a tender notice appears, the technical requirements have usually been written. Watch only tenders and the system runs perfectly every day, every log is green, and you are forever outside the window where the outcome can still be shaped, a step behind everyone else.

The other end leaked too: the original plan left out award results. Without them, the team could not see who a project finally went to, nor check whether its own early judgement had been right. So coverage was stretched in both directions — earlier to procurement intentions, to arrive before the requirements are fixed, and later to award results, so every lead has a beginning and an end. In the daily report, procurement intentions get a column of their own, called “early opportunities”, sorted by expected purchase date.

<figure>
  <img src="/figures/procurement-intelligence-retrospective/window-en.png" width="1600" height="819" loading="lazy" alt="Schematic timeline: procurement intentions are published about 30 days before the tender notice, and award results after it. The original plan covered only the days around the tender notice; the revised one runs from intentions to awards." />
  <figcaption><strong>Moving the watch window</strong>Schematic. Procurement intentions must be published about 30 days before purchasing begins, while the specifications are still open; when awards are announced varies by project, so its position here is illustrative. The original plan sampled only around the tender notice; the revised one follows a project from intention to award.</figcaption>
</figure>

Another invisible failure hides in deduplication. One project usually produces several notices: the tender, amendments, extensions, clarifications, the result. Deduplicate by title and a later amendment can easily be swallowed as a repeat — and the amendment is precisely where the deadline moved or the qualification requirements changed. So deduplication goes by project code: one project, many notices, and every amendment, extension and clarification is pushed again.

## When a miss and a false alarm don't cost the same

The third quiet failure lived in the judgment layer. The spec asked for “fewer and more accurate”, which sounds disciplined; but once you price the two kinds of error, the direction turns around.

A false alarm has a concrete cost: a salesperson spends two minutes on it and crosses it out. A miss can cost a large project. Worse, a miss is as silent as a dead source: a filtered-out lead never appears in the morning message, and nobody knows it existed. And in practice, procurement notices rarely say “AI agent” in the title; tighten the rules too far, and the first leads shut out are often the most valuable ones.

So the judgment layer was turned **toward recall: better one lead too many than one missed**. Recall runs on two channels, and the system takes their union. One is a coarse keyword screen in three groups — core technology, application scenarios, compute infrastructure — tuned to over-include; English terms are matched on word boundaries, so the “AI” inside “CHAIN” doesn't count. The other is a whitelist of purchasing organisations: anything they publish goes into the pool, whatever its title.

Once in the pool, each notice is read closely by a locally deployed language model. It reads the tender documents, not the title: it extracts the qualification thresholds and bidding requirements, compares them item by item with what we can do, grades the lead A, B or C, and writes down why — where we are strong, what we lack, and whether to bid alone or with a partner. What the model says is held to stricter rules:

- Output must be structured and is checked by a separate, deterministic script; anything that fails is marked “needs review”. **The system may not fall back to a plausible-looking answer**, and the model may not declare that it has checked itself;
- Every piece of evidence must be traceable to the original text in the input; if any piece is not, the whole item goes to review and raises an alert;
- A project with a notice but no tender documents can be graded B at most — optimism without evidence does not reach the conclusion;
- Grading quality is judged against a hand-labelled set and feedback from sales, never by the model marking its own work.

Which model to use was decided the same way. The same ten projects went through three channels: the local model gave 36 pieces of evidence and every one could be traced; a cloud API gave 22, of which 18 could be traced; a third, proxied channel failed on all ten calls. The local model runs at temperature zero, so grading the same batch twice gives the same result. It is reproducible, and it costs nothing in API fees.

Leads graded C were not thrown away. C-grade and needs-review leads are stored like any other, can be looked up on the list page at any time, and the report's summary line gives the count for each grade. On the policy side, too, “result announcement” notices screened out by the rules are counted in the summary line. The reason fits in one sentence: **whatever the rules hold back, if it leaves no trace, has been silently discarded.**

The daily report itself once said something false. One message read “graded A 2 · B 1” on one line and “no A/B leads to push today” a few lines below, contradicting itself. The cause: the two lines each counted from a different query. The fix was to make the summary line and the empty-list note share one set of numbers, and to split “why it is empty” into sentences that cannot be confused with one another:

| Situation | What the report says |
| --- | --- |
| Grading did not run today | Grading did not run today; whether there are A/B leads is unknown |
| It ran, and there is genuinely no A or B | No A/B leads today (C-grade and needs-review items are stored; see the list page) |
| There are A/B leads, all already pushed | N A/B leads today, all pushed before; not repeated |
| There are A/B leads, none still open | N A/B leads today, none still open for bids (expired or closed); not pushed |

Four sentences for four situations. The first two above all must never blur: “didn't run” and “found nothing” are different things, and a scheduled job that never fired does not mean there were no leads today.

## A receipt for “nothing”

Looking back, these fixes are scattered across the daily report: the first line gives each source's count, the second gives the spread of grades, an empty list carries an honest note, and C-grade leads wait on the list page. All of it is true, but the reader has to assemble it. If I built it again, I would gather them into one form: after the report's conclusion, a coverage receipt.

“No major leads today” would no longer appear on its own. It would read “Checked 10 of 11 sources; no major leads”, followed by four lines, each answering one question:

- **Where it looked**: which sources answered and which did not;
- **Which period it covered**: the publication window this report spans;
- **What it couldn't see**: the sources that went dark and why — timed out, banned, or redesigned;
- **What it held back for you**: how many items grading filtered out and on what grounds, with a few samples and links to the originals.

Of the four lines, the system already had the groundwork for three: per-source counts, the markers for dark sources, and the retained filtered leads. What was missing was the time window and the reason a source went dark — the run records already held the errors and HTTP statuses; they had simply never been written into the report. Adding them would not take much.

<figure>
  <img src="/figures/procurement-intelligence-retrospective/receipt-en.png" width="1600" height="919" loading="lazy" alt="Comparison: on the left, the spec's wording, a report that says only “No major leads today”; on the right, the same conclusion with a coverage receipt that reads “Checked 10 of 11 sources” and lists where it looked, the time window, what it didn't see, and what it held back." />
  <figcaption><strong>The coverage receipt</strong>Schematic. The left side is the wording in the original spec, which the system did not adopt at launch; the right side is how I would do it next time. The source count and the number of filtered items are illustrative, not real data.</figcaption>
</figure>

The point of a receipt is not more information. It is to make “nothing” checkable. A glance tells a salesperson whether today's calm is the calm of a search that ran, or the calm of a search that never reached anything; and the few items held back can be pulled out at any time to judge whether the filter has tightened too far again.

## When to trust “nothing to report”

Seen this way, all of these fixes do the same thing: they stop the system from dressing up “I didn't see it” as “it isn't there”. A dark source is a blind spot in collection; watching only tenders is a blind spot in time; deduplicating by title is a blind spot in bookkeeping; chasing precision is a blind spot in the filter. They share one trait: unless the system owns up to them, the people using it can never find out.

The most durable lesson this system taught me is simple. When a machine reports “all normal, nothing today”, don't relax yet; look at its receipt first. **Only a system that can name its own blind spots is worth believing when it says there is nothing.**
