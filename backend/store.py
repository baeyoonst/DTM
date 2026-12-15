"""SQLite persistence and an audited, one-time import of the club's public record."""
import datetime as dt
import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
try:
    from .stats_engine import DOUBLES_PAIR_MIN_MATCHES, MONTHLY_RATE_MIN_MATCHES, rollup
except ImportError:
    from stats_engine import DOUBLES_PAIR_MIN_MATCHES, MONTHLY_RATE_MIN_MATCHES, rollup
DB_PATH = os.environ.get('DTM_DB_PATH', '/workspace/data/app.db')
ARCHIVE = Path(__file__).parent / 'data' / 'club_archive.json'
RESULT_OVERRIDE_COLUMN = "result_override TEXT CHECK(result_override IN ('a','b','draw'))"
SCHEMA = f'''
CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL COLLATE NOCASE UNIQUE,
    guest INTEGER NOT NULL DEFAULT 0 CHECK(guest IN (0,1)), source_id TEXT UNIQUE
);
CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY, date TEXT NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('singles','doubles')),
    score_a INTEGER NOT NULL CHECK(score_a BETWEEN 0 AND 99),
    score_b INTEGER NOT NULL CHECK(score_b BETWEEN 0 AND 99),
    source_id INTEGER UNIQUE, created_at TEXT NOT NULL,
    {RESULT_OVERRIDE_COLUMN}
);
CREATE TABLE IF NOT EXISTS participants (
    match_id INTEGER NOT NULL REFERENCES matches(id),
    member_id INTEGER NOT NULL REFERENCES members(id),
    side TEXT NOT NULL CHECK(side IN ('a','b')), seat INTEGER NOT NULL,
    position TEXT NOT NULL DEFAULT 'unknown' CHECK(position IN ('fore','back','unknown')),
    PRIMARY KEY(match_id,member_id), UNIQUE(match_id,side,seat)
);
CREATE INDEX IF NOT EXISTS idx_matches_date ON matches(date,id);
CREATE TABLE IF NOT EXISTS rollups (scope TEXT PRIMARY KEY, payload TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
'''
def now():
    return dt.datetime.now(dt.timezone.utc).isoformat()
@contextmanager
def connection(write=False):
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=15)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute('PRAGMA foreign_keys=ON')
        conn.execute('BEGIN IMMEDIATE' if write else 'BEGIN')
        yield conn
        conn.commit()
    except BaseException:
        conn.rollback()
        raise
    finally:
        conn.close()
def meta(conn, key, default=None):
    row = conn.execute('SELECT value FROM metadata WHERE key=?', (key,)).fetchone()
    return json.loads(row[0]) if row else default
def set_meta(conn, key, value):
    conn.execute('INSERT OR REPLACE INTO metadata VALUES (?,?)', (key, json.dumps(value, ensure_ascii=False)))
def read_data(conn):
    members = [dict(id=r['id'], name=r['name'], guest=bool(r['guest']))
               for r in conn.execute('SELECT id,name,guest FROM members ORDER BY id')]
    by_id = {m['id']: m for m in members}
    matches = {}
    for r in conn.execute('SELECT id,date,kind,score_a,score_b,source_id,result_override FROM matches ORDER BY date,id'):
        matches[r['id']] = dict(**dict(r), team_a=[], team_b=[], positions={}, sample=False)
    for row in conn.execute('SELECT * FROM participants ORDER BY match_id,side,seat'):
        match = matches[row['match_id']]
        match['team_' + row['side']].append(by_id[row['member_id']])
        match['positions'][str(row['member_id'])] = row['position']
    return members, list(matches.values())
def rebuild(conn):
    members, matches = read_data(conn)
    scopes = {'all': matches}
    for m in matches:
        scopes.setdefault(m['date'][:7], []).append(m)
    # Removing the last game in a month must also remove that month's cached totals.
    conn.execute('DELETE FROM rollups')
    for key, games in scopes.items():
        stats = rollup(members, games, key != 'all')
        conn.execute('INSERT OR REPLACE INTO rollups VALUES (?,?)',
                     (key, json.dumps(stats, ensure_ascii=False, separators=(',', ':'))))
    set_meta(conn, 'updated_at', now())
    set_meta(conn, 'pair_min_matches', DOUBLES_PAIR_MIN_MATCHES)
    set_meta(conn, 'monthly_rate_min_matches', MONTHLY_RATE_MIN_MATCHES)
def get_rollup(conn, scope):
    row = conn.execute('SELECT payload FROM rollups WHERE scope=?', (scope,)).fetchone()
    return json.loads(row[0]) if row else dict(rankings=[], pairs=[], players={},
                                               awards=dict(mvp=[], most_wins=[], highest_rate=[]))
def import_archive(conn):
    source = json.loads(ARCHIVE.read_text(encoding='utf-8'))
    lookup = {}
    for m in source['members']:
        cursor = conn.execute('INSERT INTO members(name,source_id) VALUES (?,?)', (m['display_name'], m['id']))
        lookup[m['id']] = cursor.lastrowid
    for m in sorted(source['matches'], key=lambda x: (x['played_on'], x['id'])):
        conn.execute('INSERT INTO matches(id,date,kind,score_a,score_b,source_id,created_at) VALUES (?,?,?,?,?,?,?)',
                     (m['id'], m['played_on'], 'doubles', m['team_a_games'], m['team_b_games'], m['id'], m['created_at']))
        for side in ['a', 'b']:
            for seat in [1, 2]:
                mid = lookup[m[f'team_{side}_player_{seat}']]
                conn.execute('INSERT INTO participants VALUES (?,?,?,?,?)',
                             (m['id'], mid, side, seat, 'back' if seat == 1 else 'fore'))
    rebuild(conn)
    observed = get_rollup(conn, 'all')['players']
    for original in source['leaderboard']:
        player = observed[str(lookup[original['member_id']])]
        for a, b in [('points', 'rating_points'), ('played', 'matches_played'), ('wins', 'wins'),
                     ('draws', 'draws'), ('losses', 'losses'), ('game_difference', 'game_difference')]:
            if player[a] != original[b]:
                raise ValueError('원본과 이전 기록의 집계가 일치하지 않습니다: ' + a)
        if abs(player['win_rate'] - 100 * original['win_rate']) > .0000001:
            raise ValueError('이전 승률 검증에 실패했습니다.')
    set_meta(conn, 'source', dict(url=source['source'], imported_at=source['captured_at'],
                                  matches=len(source['matches']), members=len(source['members'])))
def initialize():
    with connection(write=True) as conn:
        conn.executescript(SCHEMA)
        conn.execute('BEGIN IMMEDIATE')
        # Null preserves the original score-based result and existing rollups.
        if not any(row['name'] == 'result_override' for row in conn.execute('PRAGMA table_info(matches)')):
            conn.execute('ALTER TABLE matches ADD COLUMN ' + RESULT_OVERRIDE_COLUMN)
        if not meta(conn, 'source'):
            # Never mix archive identities with an unrelated or user-modified database.
            if conn.execute('SELECT count(*) FROM members').fetchone()[0]:
                raise RuntimeError('기존 데이터를 보존한 뒤 원본 기록을 이전해야 합니다.')
            import_archive(conn)
        elif (meta(conn, 'pair_min_matches') != DOUBLES_PAIR_MIN_MATCHES
              or meta(conn, 'monthly_rate_min_matches') != MONTHLY_RATE_MIN_MATCHES):
            # Refresh derived totals without reimporting or editing the match ledger.
            rebuild(conn)
