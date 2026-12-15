"""Tennis statistics, computed in chronological playing order."""
from fractions import Fraction
from itertools import combinations
MONTHLY_RATE_MIN_MATCHES = 5
DOUBLES_PAIR_MIN_MATCHES = 5
def empty_record():
    return dict(played=0, wins=0, draws=0, losses=0, win_rate=0.0)
def outcome(own, other):
    return 'W' if own > other else 'D' if own == other else 'L'
def match_outcome(match, side):
    override = match.get('result_override')
    if override == 'draw':
        return 'D'
    if override is not None:
        return 'W' if override == side else 'L'
    other = 'b' if side == 'a' else 'a'
    return outcome(match['score_' + side], match['score_' + other])
def rate(record):
    n = record['played']
    return Fraction(2 * record['wins'] + record['draws'], 2 * n) if n else Fraction(0)
def record_result(record, result, position=False):
    record['played'] += 1
    record[{'W': 'wins', 'D': 'draws', 'L': 'losses'}[result]] += 1
    record['win_rate'] = (record['wins'] / record['played'] if position else float(rate(record))) * 100
def new_player(member):
    return {**member, **empty_record(), 'rank': 0, 'points': 0, 'recent': [], 'streak': 0,
            'best_streak': 0, 'change': 0, 'games_for': 0, 'games_against': 0, 'game_difference': 0}
def sides(match):
    for a, b in [('a', 'b'), ('b', 'a')]:
        yield match['team_' + a], match['team_' + b], match['score_' + a], match['score_' + b], match_outcome(match, a)
def collect(members, matches):
    players = {member['id']: new_player(member) for member in members}
    pairs = {}
    for match in matches:
        for team, _, own, other, result in sides(match):
            for member in team:
                p = players[member['id']]
                record_result(p, result)
                p['points'] = 0 if p['guest'] else 3 * p['wins'] + p['draws']
                p['streak'] = p['streak'] + 1 if result == 'W' else 0
                p['best_streak'] = max(p['best_streak'], p['streak'])
                p['recent'] = [*p['recent'][-4:], result]
                p['games_for'] += own
                p['games_against'] += other
                p['game_difference'] += own - other
            if len(team) == 2:
                key = tuple(sorted(m['id'] for m in team))
                pair = pairs.setdefault(key, {**empty_record(), 'members': sorted(team, key=lambda m: m['id'])})
                record_result(pair, result)
    return players, list(pairs.values())
def rank_rows(players, active_only=False):
    rows = [p for p in players.values() if not p['guest'] and (p['played'] or not active_only)]
    rows.sort(key=lambda p: (-p['points'], -rate(p), -p['game_difference'], p['name'], p['id']))
    for i, player in enumerate(rows, start=1):
        player['rank'] = i
    return rows
def leaders(rows, metric):
    if not rows:
        return []
    best = max(map(metric, rows))
    return [p for p in rows if metric(p) == best]
def rollup(members, matches, monthly=False):
    players, pairs = collect(members, matches)
    ranked = rank_rows(players, active_only=monthly)
    if matches:
        prev, _ = collect(members, [m for m in matches if m['date'] < matches[-1]['date']])
        rank_rows(prev, active_only=monthly)
        for player in ranked:
            old = prev[player['id']]
            player['change'] = old['rank'] - player['rank'] if old['played'] and old['rank'] else 0
    eligible = [p for p in ranked if p['played']]
    rate_candidates = [p for p in eligible if p['played'] >= MONTHLY_RATE_MIN_MATCHES] if monthly else eligible
    rate_leaders = leaders(rate_candidates, rate)
    awards = {
        'mvp': rate_leaders if monthly else [],
        'most_wins': leaders(eligible, lambda p: p['wins']),
        'highest_rate': rate_leaders,
    }
    pairs = [pair for pair in pairs if pair['played'] >= DOUBLES_PAIR_MIN_MATCHES]
    pairs.sort(key=lambda p: (-rate(p), -p['played']))
    return dict(rankings=ranked, pairs=pairs, awards=awards, players=players)
def player_breakdown(member_id, player, matches):
    partners, opponents, mine = {}, {}, []
    positions = {p: empty_record() for p in ['fore', 'back']}
    for match in matches:
        for team, other_team, _, _, result in sides(match):
            if not any(m['id'] == member_id for m in team):
                continue
            mine.append(match)
            for group, people in [(partners, team), (opponents, other_team)]:
                for member in people:
                    if member['id'] != member_id:
                        item = group.setdefault(member['id'], {**empty_record(), 'member': member})
                        record_result(item, result)
            pos = match['positions'].get(str(member_id))
            if match['kind'] == 'doubles' and pos in positions:
                record_result(positions[pos], result, position=True)
    def sorted_records(group):
        return sorted(group.values(), key=lambda x: (-x['played'], -rate(x), x['member']['id']))
    return dict(player=player, partners=sorted_records(partners), opponents=sorted_records(opponents),
                positions=positions, matches=mine[::-1])
def recommend_teams(members, players):
    ids = sorted(m['id'] for m in members)
    index = {m['id']: m for m in members}
    adjusted = {}
    for mid in ids:
        p = players[str(mid)]
        # Five prior games at the neutral, 50% club average.
        adjusted[mid] = 100 * (p['wins'] + .5 * p['draws'] + 2.5) / (p['played'] + 5)
    options = []
    for partner in ids[1:]:
        a = [ids[0], partner]
        b = [i for i in ids if i not in a]
        ra, rb = (sum(adjusted[m] for m in team) / 2 for team in [a, b])
        options.append(dict(team_a=[index[i] for i in a], team_b=[index[i] for i in b],
                            rate_a=ra, rate_b=rb, gap=abs(ra-rb)))
    options.sort(key=lambda o: o['gap'])
    return dict(options=options, limited=any(players[str(i)]['played'] < 5 for i in ids))
