"""DTM's server-side record, leaderboard and match recommendation API."""
import datetime as dt
import re
import sqlite3
from typing import Literal, Optional
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, StrictInt, StrictBool, conint
try:
    from . import store
    from .stats_engine import player_breakdown, recommend_teams
except ImportError:
    import store
    from stats_engine import player_breakdown, recommend_teams
app = FastAPI(title='DAS TENNIS MATCH')
store.initialize()
class MatchIn(BaseModel):
    date: str
    kind: Literal['singles', 'doubles']
    team_a: list[StrictInt]
    team_b: list[StrictInt]
    score_a: StrictInt = Field(ge=0, le=99)
    score_b: StrictInt = Field(ge=0, le=99)
    positions: dict[str, Literal['fore', 'back', 'unknown']] = Field(default_factory=dict)
class MatchEditIn(BaseModel):
    score_a: conint(strict=True, ge=0, le=99)
    score_b: conint(strict=True, ge=0, le=99)
    # Explicit null switches the match back to score-based scoring.
    result_override: Optional[Literal['a', 'b', 'draw']] = Field(...)
class MemberIn(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    guest: StrictBool = False
def bad(message):
    return HTTPException(status_code=400, detail=message)
@app.get('/api/health')
def health():
    return {'ok': True}
@app.get('/api/dashboard')
def dashboard(month: Optional[str] = None):
    if month is not None and not re.fullmatch(r'\d{4}-(0[1-9]|1[0-2])', month):
        raise bad('올바른 연도와 월을 선택해 주세요.')
    with store.connection() as conn:
        members, games = store.read_data(conn)
        stats = store.get_rollup(conn, month or 'all')
        selected = [g for g in games if not month or g['date'].startswith(month)]
        this_month = dt.date.today().strftime('%Y-%m')
        return dict(members=members, rankings=stats['rankings'], matches=selected[::-1],
                    pairs=stats['pairs'], awards=stats['awards'], total_matches=len(games),
                    month_matches=sum(g['date'].startswith(this_month) for g in games),
                    participant_count=sum(p['played'] > 0 for p in stats['players'].values()),
                    best_streak=max((r['best_streak'] for r in stats['rankings']), default=0),
                    months=sorted({m['date'][:7] for m in games}, reverse=True), sample_count=0,
                    updated_at=store.meta(conn, 'updated_at'), source=store.meta(conn, 'source'))
@app.get('/api/players/{member_id}')
def player_detail(member_id: int):
    with store.connection() as conn:
        player = store.get_rollup(conn, 'all')['players'].get(str(member_id))
        if not player:
            raise HTTPException(status_code=404, detail='존재하지 않는 선수예요.')
        _, games = store.read_data(conn)
        return player_breakdown(member_id, player, games)
@app.post('/api/members', status_code=201)
def create_member(data: MemberIn):
    name = data.name.strip()
    if not name:
        raise bad('참가자 이름을 입력해 주세요.')
    with store.connection(write=True) as conn:
        try:
            mid = conn.execute('INSERT INTO members(name,guest) VALUES (?,?)', (name, int(data.guest))).lastrowid
        except sqlite3.IntegrityError:
            raise bad('같은 이름의 참가자가 있어요. 목록에서 선택하거나 식별할 이름을 입력해 주세요.')
        store.rebuild(conn)
        return dict(id=mid, name=name, guest=data.guest)
@app.post('/api/matches', status_code=201)
def create_match(data: MatchIn):
    try:
        day = dt.date.fromisoformat(data.date)
    except ValueError:
        raise bad('경기 날짜를 확인해 주세요.')
    if day.isoformat() != data.date or day > dt.date.today():
        raise bad('경기일은 오늘 또는 과거 날짜여야 해요.')
    n = 1 if data.kind == 'singles' else 2
    ids = data.team_a + data.team_b
    if len(data.team_a) != n or len(data.team_b) != n:
        raise bad('경기 유형에 맞게 팀원을 선택해 주세요.')
    if len(set(ids)) != 2*n:
        raise bad('한 선수가 같은 경기에 두 번 참가할 수 없어요.')
    if set(data.positions) - {str(mid) for mid in ids} or (data.kind == 'singles' and data.positions):
        raise bad('리턴 위치는 해당 복식 참가자에게만 설정할 수 있어요.')
    with store.connection(write=True) as conn:
        registered = {r[0] for r in conn.execute('SELECT id FROM members')}
        if not set(ids).issubset(registered):
            raise bad('등록되지 않은 참가자가 있어요. 선수 목록을 확인해 주세요.')
        # An old shared edit link must never point to a different game after deletion.
        next_id = 1 + max(conn.execute('SELECT COALESCE(MAX(id),0) FROM matches').fetchone()[0],
                          store.meta(conn, 'last_deleted_match_id', 0))
        cursor = conn.execute('INSERT INTO matches(id,date,kind,score_a,score_b,created_at) VALUES (?,?,?,?,?,?)',
                              (next_id, data.date, data.kind, data.score_a, data.score_b, store.now()))
        for side, team in [('a', data.team_a), ('b', data.team_b)]:
            for seat, mid in enumerate(team, 1):
                conn.execute('INSERT INTO participants VALUES (?,?,?,?,?)',
                             (cursor.lastrowid, mid, side, seat, data.positions.get(str(mid), 'unknown')))
        store.rebuild(conn)
        return {'id': cursor.lastrowid}
@app.patch('/api/matches/{match_id}')
def update_match(match_id: int, data: MatchEditIn):
    missing = HTTPException(status_code=404, detail='존재하지 않는 경기예요.')
    if not -(2**63) <= match_id < 2**63:
        raise missing
    with store.connection(write=True) as conn:
        cursor = conn.execute('UPDATE matches SET score_a=?, score_b=?, result_override=? WHERE id=?',
                              (data.score_a, data.score_b, data.result_override, match_id))
        if cursor.rowcount == 0:
            raise missing
        store.rebuild(conn)
    return {'id': match_id}
@app.delete('/api/matches/{match_id}')
def delete_match(match_id: int):
    missing = HTTPException(status_code=404, detail='이미 삭제되었거나 존재하지 않는 경기예요.')
    if not 0 < match_id < 2**63:
        raise missing
    with store.connection(write=True) as conn:
        conn.execute('DELETE FROM participants WHERE match_id=?', (match_id,))
        if not conn.execute('DELETE FROM matches WHERE id=?', (match_id,)).rowcount:
            raise missing
        store.set_meta(conn, 'last_deleted_match_id', max(match_id, store.meta(conn, 'last_deleted_match_id', 0)))
        store.rebuild(conn)
    return {'id': match_id}
@app.get('/api/recommend')
def recommendation(ids: str = ''):
    parts = ids.split(',')
    if len(parts) != 4 or not all(re.fullmatch(r'[1-9]\d{0,15}', p) for p in parts):
        raise bad('참가자 4명을 선택해 주세요.')
    selected = set(map(int, parts))
    if len(selected) < 4:
        raise bad('서로 다른 참가자 4명을 선택해 주세요.')
    with store.connection() as conn:
        members, _ = store.read_data(conn)
        team = [m for m in members if m['id'] in selected]
        if len(team) != 4:
            raise bad('존재하지 않는 참가자가 있어요.')
        return recommend_teams(team, store.get_rollup(conn, 'all')['players'])
