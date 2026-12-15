"""Original Rounders Ratings V2 primitives. No external data or dependencies."""
from statistics import median
from math import isfinite, sqrt
from bisect import bisect_left, bisect_right

VERSION = 2

def finite(x):
    return isinstance(x, (int, float)) and isfinite(x)

def shrink(value, prior, opportunities, k):
    if not finite(prior) or not finite(k) or k <= 0:
        raise ValueError("Invalid prior or shrinkage constant")
    if not finite(value) or not finite(opportunities) or opportunities <= 0:
        return prior
    return prior + opportunities / (opportunities + k) * (value - prior)

def robust_z(value, peers):
    if not finite(value):
        return None
    values = [v for v in peers if finite(v)]
    if not values:
        return None
    center = median(values)
    scale = 1.4826 * median(abs(v - center) for v in values)
    if scale <= 1e-9:
        scale = sqrt(sum((v - center)**2 for v in values) / len(values))
    return max(-5, min(5, (value-center)/scale)) if scale > 1e-9 else 0.0

def weighted_score(components):
    valid = [(v,w) for v,w in components if finite(v) and finite(w) and w > 0]
    total = sum(w for _,w in valid)
    return sum(v*w for v,w in valid)/total if total else None

def percentile(value, peers):
    values = sorted(v for v in peers if finite(v))
    if not finite(value) or not values:
        return None
    return (bisect_left(values,value)+bisect_right(values,value))/(2*len(values))

def overall_from_percentile(p):
    if not finite(p) or not 0 <= p <= 1:
        raise ValueError("Expected percentile in [0, 1]")
    return round(55 + 44*p**1.5)

def shooting_percentage(made, attempts, league_average, k=150):
    if not finite(league_average) or not 0 <= league_average <= 1:
        raise ValueError("Invalid league shooting percentage")
    if not finite(made) or not finite(attempts) or attempts <= 0 or not 0 <= made <= attempts:
        return None
    return shrink(made/attempts, league_average, attempts, k)

POSITION_WEIGHTS = {
    "PG": (16,7,13,22,15,3,4,15,5),
    "WING": (18,10,14,14,16,8,7,8,5),
    "BIG": (16,14,6,7,6,18,17,11,5),
}
ATTRIBUTES = ("scoring","finishing","shooting","playmaking","perimeterDefense",
              "interiorDefense","rebounding","impact","availability")

def position_composite(attributes, position, pre_three_point=False):
    role = {"PG":"PG","SG":"WING","SF":"WING","PF":"BIG","C":"BIG"}.get(position)
    if role is None:
        weights = [sum(v)/3 for v in zip(*POSITION_WEIGHTS.values())]
    else:
        weights = POSITION_WEIGHTS[role]
    return weighted_score((attributes.get(key), weight) for key,weight in zip(ATTRIBUTES,weights)
                          if not (pre_three_point and key == "shooting"))


def calibrate_display_band(estimate):
    """Monotone piecewise calibration of the experimental impact score.
    Preserve the reserve and elite endpoints, compress the middle band.
    This is a global candidate curve, not a player-specific override.
    """
    knots = ((55,55), (75,75), (80,82), (92,90), (96,96), (99,99))
    estimate = max(55, min(99, estimate))
    for (x0,y0),(x1,y1) in zip(knots,knots[1:]):
        if estimate <= x1:
            return round(y0+(estimate-x0)*(y1-y0)/(x1-x0))
    return 99

def calibrated_overall(raw, role_rating, season, league, *, sample_minutes=1200, role_blend=0, rate_volume=0):
    """Separate season impact from specialist skill percentiles.
    Keep early-era missing advanced metrics explicit; do not invent BPM.
    Coefficients are experimental and must pass held-out archive benchmarks.
    """
    per, rate, ws, bpm = (raw.get(k) for k in ("per", "ws48", "ws", "bpm"))
    minutes = raw.get("minutes") or 0
    if finite(per) and finite(rate) and finite(ws):
        # Rate and cumulative contributions both matter: a specialist can
        # have a very high skill percentile without being an MVP-level player.
        estimate = 74 + .70*(per-12) + 32*(rate-.06) + .20*ws
        if finite(bpm):
            estimate += .30*bpm
        elif league == "NBA" and season < 1974:
            # Missing defensive box-score coverage: retain the role composite
            # as a larger component rather than fabricating advanced metrics.
            estimate = .30*estimate + .70*role_rating
        if finite(bpm):
            # Compare generalized rate/role blends without changing the baseline.
            equivalent_ws = rate * 2400 / 48
            estimate += rate_volume * .20 * (equivalent_ws - ws)
            estimate = (1-role_blend)*estimate + role_blend*role_rating
        if estimate > 96:
            estimate = 96 + .55*(estimate-96)
        # OVR measures demonstrated playing ability, while availability remains
        # a separate attribute. An established partial season should not
        # receive the same uncertainty penalty as a tiny sample.
        reliability = min(1, minutes/sample_minutes)**.5 if minutes > 0 else 0
        # Small samples regress toward a reserve-level prior, not star status.
        estimate = 70 + reliability*(estimate-70)
        return calibrate_display_band(estimate)
    return round(max(55,min(99,70+(role_rating-70)*(minutes/(minutes+400) if minutes>0 else 0))))
