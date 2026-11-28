"""Add baseline, lift, afterglow, Steam tags and showcase terms to public/data/data.json.

Usage:
    python3 scripts/enrich/enrich.py [cache_dir]

Reads Gamalytic dumps from cache_dir (see fetch_gamalytic.py) and scripts/enrich/showcase-terms.json.
Writes public/data/data.json (in place) and public/data/series.json (weekly wishlist curve per game,
loaded lazily by the game page).

Definitions (T = the game's first-show date):
  baseRate   organic wishlists/day before the show: (W[T-7] - W[T-28]) / 21.
             Pages created inside that span use the days they existed (at least 7).
             Pages created after T-7 (fresh reveals) have no organic baseline: 0.
  expected   baseRate * 14, floored at 0: what the 14-day window would have added on trend.
  lift       wishlists above trend: dWL * (1 - expected / dWL_now), where dWL_now is the window gain in
             today's Gamalytic history (the model has been revised for some games since June).
  liftX      dWL_now / expected, when expected >= 50: how many times faster than trend.
  dWL30/90   W[T+30] - W[T-7], W[T+90] - W[T-7].
  pacePost   (W[T+30] - W[T+7]) / 23, wishlists/day after the window.
  paceRatio  pacePost / baseRate, when baseRate >= 1/day.
  launchedAt release date when the game launched between T-7 and T+90 (wishlists convert to sales,
             so the later numbers drop for reasons unrelated to the show).
dWL itself is not recomputed: the published T-7/T+7 numbers stay as they were in June.
"""
import datetime as dt
import json
import os
import statistics
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.path.join(ROOT, 'public', 'data', 'data.json')
SERIES = os.path.join(ROOT, 'public', 'data', 'series.json')
TERMS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'showcase-terms.json')
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.cache', 'gamalytic')
DAY = 86_400_000
SERIES_OFFSETS = list(range(-35, 120, 7))  # weekly points from T-35 to T+119


def show_date(s):
    # '2026-06-06/07' -> first day
    return dt.datetime.strptime(s[:10], '%Y-%m-%d').replace(tzinfo=dt.timezone.utc)


def ms(d):
    return int(d.timestamp() * 1000)


class Curve:
    def __init__(self, raw):
        h = sorted(raw.get('history') or [], key=lambda r: r['timeStamp'])
        self.t = [r['timeStamp'] for r in h if r.get('wishlists') is not None]
        self.w = [r['wishlists'] for r in h if r.get('wishlists') is not None]
        self.created = raw.get('storePageCreationDate')

    def at(self, t):
        """Wishlists at time t (ms), linear between daily points. 0 before the page existed."""
        if self.created and t < self.created:
            return 0
        if not self.t or t < self.t[0] - 2 * DAY or t > self.t[-1] + 2 * DAY:
            return None
        if t <= self.t[0]:
            return self.w[0]
        if t >= self.t[-1]:
            return self.w[-1]
        lo, hi = 0, len(self.t) - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if self.t[mid] <= t:
                lo = mid
            else:
                hi = mid
        t0, t1, w0, w1 = self.t[lo], self.t[hi], self.w[lo], self.w[hi]
        return round(w0 + (w1 - w0) * (t - t0) / (t1 - t0)) if t1 > t0 else w0


def enrich_game(g, raw):
    T = ms(show_date(g['date']) + dt.timedelta(hours=12))
    c = Curve(raw)
    W = lambda days: c.at(T + days * DAY)
    out = {}

    created = c.created
    if created and created > T - 7 * DAY:
        base = 0.0  # fresh reveal: no page, no organic trend
    else:
        start_days = 28
        if created and created > T - 28 * DAY:
            start_days = int((T - 7 * DAY - created) / DAY) + 7
        w_end, w_start = W(-7), W(-start_days)
        span = start_days - 7
        base = (w_end - w_start) / span if (w_end is not None and w_start is not None and span >= 7) else None

    w_m7, w_p7, w_p30, w_p90 = W(-7), W(7), W(30), W(90)
    d_now = w_p7 - w_m7 if (w_m7 is not None and w_p7 is not None) else None
    if base is not None and g['dWL'] is not None and d_now is not None:
        expected = max(base, 0) * 14
        out['baseRate'] = round(base, 1)
        out['expected'] = round(expected)
        if d_now > 0:
            # Gamalytic has re-modelled some games since June. The share of the window's gain that is
            # above trend comes from today's history and is applied to the published June dWL.
            share = max(min((d_now - expected) / d_now, 1.0), -5.0)
            out['lift'] = round(g['dWL'] * share)
            out['liftX'] = round(d_now / expected, 2) if expected >= 50 else None
        else:
            out['lift'] = round(g['dWL'] - expected)
            out['liftX'] = None

    if w_m7 is not None:
        out['dWL30'] = w_p30 - w_m7 if w_p30 is not None else None
        out['dWL90'] = w_p90 - w_m7 if w_p90 is not None else None
    if w_p7 is not None and w_p30 is not None:
        post = (w_p30 - w_p7) / 23
        out['pacePost'] = round(post, 1)
        out['paceRatio'] = round(post / base, 2) if base is not None and base >= 1 else None

    rel = raw.get('releaseDate')
    if rel and T - 7 * DAY <= rel <= T + 90 * DAY:
        out['launchedAt'] = dt.datetime.fromtimestamp(rel / 1000, dt.timezone.utc).strftime('%Y-%m-%d')

    out['tags'] = (raw.get('tags') or [])[:6]
    out['genres'] = [x for x in (raw.get('genres') or []) if x not in ('Indie', 'Early Access', 'Free To Play', 'Free to Play')][:3]

    series = [W(o) for o in SERIES_OFFSETS]
    return out, series


def main():
    data = json.load(open(DATA))
    terms = {k: v for k, v in json.load(open(TERMS)).items() if not k.startswith('_')}
    series = {'offsets': SERIES_OFFSETS, 'games': {}}
    n = 0
    for g in data['games']:
        for k in ('baseRate', 'expected', 'lift', 'liftX', 'dWL30', 'dWL90', 'pacePost', 'paceRatio', 'launchedAt', 'tags', 'genres'):
            g.pop(k, None)
        if not g['id'] or g['dWL'] is None:
            continue
        p = os.path.join(CACHE, f"{g['id']}.json")
        if not os.path.exists(p):
            continue
        raw = json.load(open(p))
        if raw.get('missing'):
            continue
        extra, s = enrich_game(g, raw)
        g.update(extra)
        series['games'][g['id']] = s
        n += 1

    for s in data['showcases']:
        s['terms'] = terms.get(s['id'])

    meta = data['meta']
    meta['enrichedDate'] = dt.date.today().isoformat()
    meta['methodology'] = [m for m in meta['methodology'] if not m.startswith(('Baseline:', 'Afterglow:', 'Tags'))] + [
        'Baseline: organic pace before the show, (W[T−7] − W[T−28]) / 21 wishlists a day. Lift = dWL minus what that pace would have added over the 14-day window. Fresh reveals have no baseline, so their lift equals dWL.',
        'Afterglow: wishlists at T+30 and T+90 against T−7, and the daily pace from T+7 to T+30 against the baseline. Games that launched within 90 days of the show are flagged: launch converts wishlists into sales.',
        f'Tags, genres, baseline and afterglow come from Gamalytic daily history pulled on {meta["enrichedDate"]}; modeled estimates may have been revised since the June snapshot.',
    ]

    with open(DATA, 'w') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    with open(SERIES, 'w') as f:
        json.dump(series, f, separators=(',', ':'))

    lifts = [g['lift'] for g in data['games'] if g.get('lift') is not None]
    print(f'enriched {n} games; lift for {len(lifts)}; median lift {statistics.median(lifts):.0f}')


if __name__ == '__main__':
    main()
