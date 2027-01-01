# Rules fixed before the results were computed (2026-12-31)

What had been seen when this was written: the column names of the three data files, the coverage years of each
series, and the levels of debt in 2019–2031 for eight countries from the IMF forecast. No decomposition, no list
of episodes and no share of any route had been computed.

## Debt-reduction episodes

- Series: IMF "Public Finances in Modern History" gross public debt, percent of GDP (`d`), annual.
- Countries: the 18 in the Jordà–Schularick–Taylor database (JST, release 6). Years 1816–2024.
- An episode starts at a peak and ends at the lowest point reached before the ratio climbs more than 10 points
  above that running minimum.
- Kept: a fall of at least 30 points that is also at least one quarter of the peak.

## One amendment, made before any decomposition was run

For Britain before 1830 the IMF series and the Bank of England series disagree by up to 78 points (1821: 261
against 183), because they divide by different GDP estimates; from 1830 they agree within a few points. Britain
1816–1829 therefore takes debt, interest, primary surplus and GDP all from the Bank of England workbook, so that
the years are consistent with each other, and the series passes to the IMF's in 1830.

## A second amendment, made after the first run

The first run left the British 1850–1914 fall undecomposed because the IMF real-growth series has no 1891, 1893
and 1901. Where IMF real growth is missing, the Bank of England's (Britain) or JST's real GDP per head times
population (others) is now used. It only fills gaps: no number that was already computed changes.

Two limits of the rule that are reported rather than repaired: it looks only at consecutive years, so Japan's fall
from 204% in 1944 to 56% in 1946 (1945 is missing) is not counted; and a 10-point tolerance breaks Britain's long
decline after 1821 into pieces, so 1821–1913 is also shown as one stretch, marked as the author's choice.

## A check added after the results (2027-01-01)

The IMF primary balance for the United States leaves 4 to 9 points of the debt change unexplained in every year
from 1947 to 1959, while JST's federal revenue and spending explain it within about 2 points. The main results
stay on the IMF series, as fixed above. As a check, reported beside the other sensitivities, the primary balance
is taken from JST's central-government accounts (revenue less spending, plus the IMF's interest) for every year
JST covers, to 2020;
Britain keeps the IMF series, because JST's post-war British accounts cannot be squared with the debt.

## Where the fall came from

With d the debt ratio, i the interest paid (share of GDP), p the primary balance (share of GDP), y real growth
and π the deflator's rise, each year:

    Δd = i − d₋₁·y/((1+y)(1+π)) − d₋₁·π/(1+π) − p + other

- y: FPP `rgc`. π: from JST nominal GDP and y, (1+g)/(1+y) − 1. Before 1870 (Britain only) from the Bank of
  England's "A millennium of macroeconomic data"; after 2020 from the IMF's forecast database.
- "other" is what is left: default and restructuring, currency revaluation, assets sold, debts taken over,
  and every mismatch between sources. It is reported, never spread over the other terms.
- Summed over the episode. A year without all of i, p, y, π makes the episode "not decomposed"; it is still listed.
- The leading route of an episode is the largest of: real growth, inflation, primary surplus, other
  (only the terms that pushed debt down compete).

## Reading rules

- An episode whose "other" term is more than half of the fall is described as "mostly not explained by the four
  ordinary terms", whatever its cause is known to be; causes are then cited from the literature.
- Sensitivity, reported with the results: thresholds 20 and 50 points; consumer prices instead of the deflator;
  10-point tolerance changed to 5 and 20.
