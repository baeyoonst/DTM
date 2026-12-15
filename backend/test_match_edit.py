"""Regression checks for corrections. All writes target temporary databases."""
import json
import os
import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
# Importing the API initializes its database; never use the live database in tests.
_boot = tempfile.TemporaryDirectory()
os.environ['DTM_DB_PATH'] = str(Path(_boot.name) / 'boot.db')
import main
import store
from fastapi import HTTPException
from pydantic import ValidationError
class MatchEditTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        db = patch.object(store, 'DB_PATH', str(Path(tmp.name) / 'club.db'))
        db.start()
        self.addCleanup(db.stop)
        store.initialize()
        self.before = main.dashboard()
        self.match = self.before['matches'][0]
    def edit(self, a, b, result=None):
        main.update_match(self.match['id'], main.MatchEditIn(score_a=a, score_b=b, result_override=result))
    def test_score_only_and_auto_draw_on_archive_match(self):
        m = self.match
        # The original latest imported game was won by A.
        self.assertGreater(m['score_a'], m['score_b'])
        before = main.player_detail(m['team_a'][0]['id'])['player']
        self.edit(6, 6)
        after = main.dashboard()
        self.assertEqual(after['total_matches'], self.before['total_matches'])
        self.assertEqual([g['id'] for g in after['matches']], [g['id'] for g in self.before['matches']])
        self.assertEqual(after['matches'][1:], self.before['matches'][1:])
        self.assertEqual(after['matches'][0], {**m, 'score_a': 6, 'score_b': 6, 'result_override': None})
        p = main.player_detail(before['id'])['player']
        self.assertEqual(p['points'], before['points'] - 2)
        self.assertEqual(p['draws'], before['draws'] + 1)
        self.assertEqual(p['wins'], before['wins'] - 1)
        self.assertEqual(p['game_difference'], before['game_difference'] - (m['score_a'] - m['score_b']))
        self.assertEqual((p['recent'][-1], p['streak']), ('D', 0))
    def test_result_only_edit_monthly_details_and_restoring_auto(self):
        m = self.match
        a, b = m['score_a'], m['score_b']
        month = m['date'][:7]
        month_before = main.dashboard(month)
        old = {p['id']: main.player_detail(p['id']) for p in m['team_a'] + m['team_b']}
        self.edit(a, b, 'b')
        store.initialize()  # Reopen: neither the archive nor its original winners are reimported.
        self.assertEqual(main.dashboard()['matches'][0], {**m, 'result_override': 'b'})
        monthly = main.dashboard(month)
        for side, delta in [('a', -1), ('b', 1)]:
            for member in m['team_' + side]:
                mid = member['id']
                new = main.player_detail(mid)
                p0, p = old[mid]['player'], new['player']
                self.assertEqual(p['points'], p0['points'] + 3 * delta)
                self.assertEqual((p['played'], p['game_difference']), (p0['played'], p0['game_difference']))
                self.assertEqual(p['recent'][-1], 'W' if delta == 1 else 'L')
                month_points = lambda d: next(r['points'] for r in d['rankings'] if r['id'] == mid)
                self.assertEqual(month_points(monthly), month_points(month_before) + 3 * delta)
                position = m['positions'][str(mid)]
                self.assertEqual(new['positions'][position]['wins'], old[mid]['positions'][position]['wins'] + delta)
                for group, people in [('partners', m['team_' + side]),
                                      ('opponents', m['team_b' if side == 'a' else 'team_a'])]:
                    for other in people:
                        if other['id'] == mid:
                            continue
                        wins = lambda d: next(r['wins'] for r in d[group] if r['member']['id'] == other['id'])
                        self.assertEqual(wins(new), wins(old[mid]) + delta)
        for award, metric in [('mvp', 'win_rate'), ('most_wins', 'wins'), ('highest_rate', 'win_rate')]:
            eligible = [p for p in monthly['rankings'] if p['played'] >= (1 if award == 'most_wins' else 5)]
            expected = {p['id'] for p in eligible if p[metric] == max(q[metric] for q in eligible)}
            self.assertEqual({p['id'] for p in monthly['awards'][award]}, expected)
        self.edit(a, b, 'draw')
        self.assertEqual(main.player_detail(m['team_b'][0]['id'])['player']['recent'][-1], 'D')
        self.edit(a, b)
        final = main.dashboard()
        for key in ['rankings', 'awards', 'pairs', 'matches', 'best_streak']:
            self.assertEqual(final[key], self.before[key])
    def test_invalid_edit_and_failed_rebuild_are_non_destructive(self):
        base = dict(score_a=0, score_b=99, result_override=None)
        for invalid in [dict(score_a=-1), dict(score_b=100), dict(score_a=True), dict(score_b=1.5),
                        dict(score_a='6'), dict(result_override='unknown')]:
            with self.subTest(invalid=invalid), self.assertRaises(ValidationError):
                main.MatchEditIn(**{**base, **invalid})
        with self.assertRaises(HTTPException) as missing:
            main.update_match(99999, main.MatchEditIn(**base))
        self.assertEqual(missing.exception.status_code, 404)
        with patch.object(store, 'rebuild', side_effect=RuntimeError('injected failure')):
            with self.assertRaises(RuntimeError):
                self.edit(0, 99, 'a')
        self.assertEqual(main.dashboard(), self.before)
    def test_guest_singles_correction(self):
        guest = main.create_member(main.MemberIn(name='테스트 게스트', guest=True))['id']
        member = self.before['members'][0]['id']
        mid = main.create_match(main.MatchIn(date='2020-01-15', kind='singles', team_a=[member],
                                team_b=[guest], score_a=6, score_b=4))['id']
        old = main.player_detail(member)['player']
        main.update_match(mid, main.MatchEditIn(score_a=1, score_b=1, result_override='b'))
        g = main.player_detail(guest)['player']
        self.assertEqual((g['wins'], g['points']), (1, 0))
        self.assertEqual(main.player_detail(member)['player']['points'], old['points'] - 3)
        monthly = main.dashboard('2020-01')
        self.assertEqual([p['id'] for p in monthly['rankings']], [member])
        self.assertEqual(monthly['matches'][0]['result_override'], 'b')
    def test_upgrade_of_existing_match_table_is_additive_and_repeatable(self):
        legacy_path = str(Path(store.DB_PATH).with_name('legacy.db'))
        with sqlite3.connect(legacy_path) as conn:
            conn.execute('CREATE TABLE matches (id INTEGER PRIMARY KEY, date TEXT, kind TEXT, score_a INTEGER, '
                         'score_b INTEGER, source_id INTEGER UNIQUE, created_at TEXT)')
            conn.execute("INSERT INTO matches VALUES (123,'2020-01-01','doubles',6,4,456,'original')")
            conn.execute('CREATE TABLE metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
            conn.execute('INSERT INTO metadata VALUES (?,?)', ('source', json.dumps({'matches': 1})))
        with patch.object(store, 'DB_PATH', legacy_path):
            store.initialize()
            store.initialize()
            with store.connection() as conn:
                rows = list(conn.execute('SELECT id,date,kind,score_a,score_b,source_id,created_at,result_override '
                                         'FROM matches'))
                self.assertEqual(list(map(tuple, rows)), [(123,'2020-01-01','doubles',6,4,456,'original',None)])
if __name__ == '__main__':
    unittest.main(verbosity=2)
