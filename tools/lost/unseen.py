"""Unseen-species estimators, as used by Kestemont et al. (2022), written out so that nothing is taken on trust.

An assemblage is a list of counts, one per work: the number of surviving documents that carry it.
"""
import math
import random
from collections import Counter


def stats(counts):
    f = Counter(counts)
    return sum(f.values()), sum(k * v for k, v in f.items()), f[1], f[2], f[3], f[4]


def chao1(counts):
    """Chao1 lower bound on the number of works there once were."""
    s, n, f1, f2, _, _ = stats(counts)
    if not n:
        return 0.0
    f0 = (n - 1) / n * (f1 * f1 / (2 * f2) if f2 else f1 * (f1 - 1) / 2)
    return s + f0


def ichao1(counts):
    s, n, f1, f2, f3, f4 = stats(counts)
    base = chao1(counts)
    if not (n and f4):
        return base
    add = (n - 3) / n * f3 / (4 * f4) * max(f1 - (n - 3) / (n - 1) * f2 * f3 / (2 * f4), 0)
    return base + add


def jackknife(counts, order=2):
    s, n, f1, f2, _, _ = stats(counts)
    if order == 1:
        return s + f1 * (n - 1) / n
    return s + f1 * (2 * n - 3) / n - f2 * (n - 2) ** 2 / (n * (n - 1))


def min_sample(counts):
    """Chao et al. (2009): how many more documents would be needed before every lost work had been seen once.
    Solves 2 f1 (1 + x) = exp(2 f2 x / f1) and returns n * x."""
    s, n, f1, f2, _, _ = stats(counts)
    if not (f1 and f2):
        return 0.0
    g = lambda x: math.log(2 * f1 * (1 + x)) - 2 * f2 * x / f1
    lo, hi = 0.0, 1.0
    while g(hi) > 0:
        hi *= 2
    for _ in range(80):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if g(mid) > 0 else (lo, mid)
    return n * lo


def bootstrap(counts, reps=1000, seed=1):
    """95% intervals in Chao's way: the bootstrap (an assemblage with the undetected works put back, resampled)
    gives the variance, and a log-normal interval is laid around the number of works (or documents) not seen."""
    rng = random.Random(seed)
    s, n, f1, f2, _, _ = stats(counts)
    f0 = max(1, math.ceil(chao1(counts) - s))
    cover = 1 - (f1 / n) * ((n - 1) * f1 / ((n - 1) * f1 + 2 * max(f2, 1)))
    ps = [k / n for k in counts]
    lam = (1 - cover) / sum(p * (1 - p) ** n for p in ps) if ps else 0
    probs = [p * (1 - lam * (1 - p) ** n) for p in ps] + [(1 - cover) / f0] * f0
    ids = range(len(probs))
    works, docs = [], []
    for _ in range(reps):
        c = list(Counter(rng.choices(ids, weights=probs, k=n)).values())
        works.append(chao1(c) - len(c))
        docs.append(min_sample(c))

    def around(seen, unseen_hat, draws):
        mean = sum(draws) / len(draws)
        var = sum((d - mean) ** 2 for d in draws) / (len(draws) - 1)
        r = math.exp(1.96 * math.sqrt(math.log(1 + var / unseen_hat ** 2)))
        return seen / (seen + unseen_hat * r), seen / (seen + unseen_hat / r)

    return around(s, chao1(counts) - s, works), around(n, min_sample(counts), docs)


def subsample(counts, share, reps=300, seed=7):
    """Draw a share of the surviving documents without replacement and estimate again."""
    rng = random.Random(seed)
    pool = [i for i, k in enumerate(counts) for _ in range(k)]
    k = max(2, round(share * len(pool)))
    seen, est = [], []
    for _ in range(reps):
        c = list(Counter(rng.sample(pool, k)).values())
        seen.append(len(c))
        est.append(chao1(c))
    q = lambda xs, p: sorted(xs)[min(len(xs) - 1, int(p * len(xs)))]
    return {"share": share, "n": k, "seen": sum(seen) / reps, "est": sum(est) / reps, "lo": q(est, 0.1), "hi": q(est, 0.9)}
