"""Run: python backend/test_stats.py. All mutations use a disposable SQLite database."""
import datetime as dt
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
_tmp = tempfile.TemporaryDirectory()
os.environ['DTM_DB_PATH'] = str(Path(_tmp.name) / 'boot.db')
import main
import store
import stats_engine as stats
from fastapi import HTTPException
from pydantic import ValidationError
class ClubTests(unittest.TestCase):
    def setUp(self):
        store.DB_PATH = str(Path(_tmp.name) / (self._testMethodName + '.db'))
        store.initialize()
        self.data = main.dashboard()
    def test_all_source_values(self):
        archive = json.loads(store.ARCHIVE.read_text())
        self.assertEqual(len(self.data['matches']), len(archive['matches']))
        by_name = {p['name']: p for p in self.data['rankings']}
        for r in archive['leaderboard']:
            p = by_name[r['display_name']]
            self.assertAlmostEqual(p['win_rate'], 100 * r['win_rate'])
            for target, source in [('played','matches_played'), ('points','rating_points'),
                                   ('wins','wins'),('draws','draws'),('losses','losses'),
                                   ('game_difference','game_difference')]:
                self.assertEqual(p[target], r[source])
        self.assertEqual(self.data['sample_count'], 0)
    def test_source_matches_and_positions(self):
        archive = json.loads(store.ARCHIVE.read_text())
        by_id = {r['id']: r for r in archive['matches']}
        names = {m['id']: m['display_name'] for m in archive['members']}
        for m in self.data['matches']:
            original = by_id[m['id']]
            self.assertEqual(m['date'], original['played_on'])
            for side in ['a','b']:
                self.assertEqual(m['score_'+side], original['team_'+side+'_games'])
                for seat, p in enumerate(m['team_'+side], 1):
                    self.assertEqual(p['name'], names[original[f'team_{side}_player_{seat}']])
                    self.assertEqual(m['positions'][str(p['id'])], 'back' if seat == 1 else 'fore')
    def test_monthly_awards(self):
        for month in self.data['months']:
            data = main.dashboard(month)
            self.assertTrue(all(m['date'].startswith(month) for m in data['matches']))
            eligible = [p for p in data['rankings'] if p['played'] >= 5]
            mvp = data['awards']['mvp']
            self.assertEqual(data['awards']['highest_rate'], mvp)
            self.assertEqual(bool(mvp), bool(eligible))
            for p in mvp:
                self.assertGreaterEqual(p['played'],5)
                self.assertEqual(stats.rate(p), max(stats.rate(x) for x in eligible))
        self.assertFalse(main.dashboard('1997-01')['awards']['mvp'])
    def test_mvp_month_boundary_and_member_cutoff(self):
        a, b = [p['id'] for p in self.data['members'][:2]]
        guest = main.create_member(main.MemberIn(name='MVP 검증 게스트', guest=True))['id']
        def win(winner, loser, day='2020-02-01'):
            main.create_match(main.MatchIn(date=day, kind='singles', team_a=[winner], team_b=[loser],
                                           score_a=6, score_b=4))
        win(b, a, '2020-01-31')
        for _ in range(4):
            win(guest, a)
            win(b, guest)
        awards = main.dashboard('2020-02')['awards']
        # Both members played five overall, but only four this month. The guest played eight.
        self.assertEqual(awards['mvp'], [])
        self.assertEqual(awards['highest_rate'], [])
        win(a, guest)
        awards = main.dashboard('2020-02')['awards']
        # At exactly five games A qualifies, even though both B and the guest have better rates.
        self.assertEqual([(p['id'], p['played'], p['win_rate']) for p in awards['mvp']], [(a, 5, 20)])
        self.assertEqual([p['id'] for p in awards['highest_rate']], [a])
        self.assertEqual([p['id'] for p in awards['most_wins']], [b])
        win(b, guest)
        self.assertEqual([p['id'] for p in main.dashboard('2020-02')['awards']['mvp']], [b])
        self.assertEqual(main.dashboard('2020-01')['awards']['mvp'], [])
    def test_pair_cutoff_counts_games_together(self):
        a, b, c = [p['id'] for p in self.data['members'][:3]]
        guest = main.create_member(main.MemberIn(name='조합 검증 게스트', guest=True))['id']
        for _ in range(4):
            main.create_match(main.MatchIn(date='2020-03-02', kind='doubles', team_a=[a, guest],
                                           team_b=[b, c], score_a=6, score_b=4))
        # Facing each other does not count as playing together.
        main.create_match(main.MatchIn(date='2020-03-02', kind='doubles', team_a=[a, b],
                                       team_b=[guest, c], score_a=6, score_b=4))
        self.assertEqual(main.dashboard('2020-03')['pairs'], [])
        # A draw in the fifth shared game qualifies both pairs, regardless of seat or side.
        main.create_match(main.MatchIn(date='2020-03-03', kind='doubles', team_a=[c, b],
                                       team_b=[guest, a], score_a=4, score_b=4))
        pairs = main.dashboard('2020-03')['pairs']
        self.assertEqual(len(pairs), 2)
        self.assertEqual([{m['id'] for m in p['members']} for p in pairs], [{a, guest}, {b, c}])
        self.assertEqual([(p['played'], p['win_rate']) for p in pairs], [(5, 90), (5, 10)])
        self.assertTrue(all(p['played'] >= 5 for p in main.dashboard()['pairs']))
    def test_existing_pair_rollups_upgraded_without_changing_records(self):
        with store.connection(write=True) as conn:
            store.set_meta(conn, 'pair_min_matches', 1)
            for row in conn.execute('SELECT scope,payload FROM rollups').fetchall():
                old = json.loads(row['payload'])
                old['pairs'].append({'played': 1})
                conn.execute('UPDATE rollups SET payload=? WHERE scope=?', (json.dumps(old), row['scope']))
        store.initialize()
        after = main.dashboard()
        for field in ['members', 'matches', 'rankings', 'pairs', 'awards', 'source']:
            self.assertEqual(after[field], self.data[field])
        for month in after['months']:
            self.assertTrue(all(p['played'] >= 5 for p in main.dashboard(month)['pairs']))
        store.initialize()
        self.assertEqual(main.dashboard()['updated_at'], after['updated_at'])
    def test_ranking_tiebreak(self):
        a, b, c = [stats.new_player(dict(name=str(i),id=i,guest=False)) for i in range(3)]
        a.update(points=9, played=6, wins=3, game_difference=22)
        b.update(points=9, played=5, wins=3, game_difference=1)
        c.update(points=9, played=5, wins=3, game_difference=2)
        self.assertEqual([p['id'] for p in stats.rank_rows({p['id']:p for p in [a,b,c]})], [2,1,0])
    def test_guest_backdated_draw_and_details(self):
        guest = main.create_member(main.MemberIn(name='검증 게스트',guest=True))['id']
        pids = [p['id'] for p in self.data['members'][:3]]
        old = main.player_detail(pids[0])['player']
        game = main.MatchIn(date='2025-01-01',kind='doubles',team_a=[pids[0],guest],team_b=pids[1:],
                            score_a=4,score_b=4,positions={str(pids[0]):'back'})
        main.create_match(game)
        new = main.player_detail(pids[0])
        self.assertEqual(new['player']['points'], old['points']+1)
        self.assertEqual(new['player']['draws'], old['draws']+1)
        self.assertEqual(new['player']['game_difference'], old['game_difference'])
        self.assertEqual(main.player_detail(guest)['player']['streak'],0)
        self.assertNotIn(guest, [p['id'] for p in main.dashboard()['rankings']])
        self.assertEqual(main.player_detail(guest)['player']['points'],0)
        self.assertIn(guest,[p['member']['id'] for p in new['partners']])
        self.assertEqual(new['matches'][-1]['date'],'2025-01-01')
        self.assertEqual(main.dashboard('2025-01')['awards']['mvp'],[])
        self.assertEqual(main.dashboard('2025-01')['awards']['highest_rate'], [])
    def test_all_details_crosscheck(self):
        for p in self.data['members']:
            details = main.player_detail(p['id'])
            rows = details['matches']
            self.assertEqual(len(rows), details['player']['played'])
            recent, streak, best = [], 0, 0
            for m in rows[::-1]:
                own = 'a' if p in m['team_a'] else 'b'
                result = stats.outcome(m['score_'+own],m['score_'+('b' if own=='a' else 'a')])
                recent.append(result)
                streak = streak + 1 if result == 'W' else 0
                best = max(best,streak)
            self.assertEqual(recent[-5:],details['player']['recent'])
            self.assertEqual(streak,details['player']['streak'])
            self.assertEqual(best,details['player']['best_streak'])
            self.assertEqual(sum(p['played'] for p in details['partners']),len(rows))
            self.assertEqual(sum(p['played'] for p in details['opponents']),2*len(rows))
            self.assertEqual(sum(p['played'] for p in details['positions'].values()),len(rows))
            for pos in details['positions'].values():
                if pos['played']: self.assertAlmostEqual(pos['win_rate'],100*pos['wins']/pos['played'])
    def test_recommendations(self):
        result = main.recommendation('1,2,3,4')
        self.assertEqual(len(result['options']),3)
        self.assertEqual([o['gap'] for o in result['options']],sorted(o['gap'] for o in result['options']))
        for o in result['options']:
            self.assertEqual({m['id'] for m in o['team_a']+o['team_b']},{1,2,3,4})
        with self.assertRaises(HTTPException): main.recommendation('1,1,3,4')
    def test_persistence_and_validation(self):
        body = dict(date='2026-01-01',kind='singles',team_a=[1],team_b=[2],score_a=6,score_b=4)
        for change in [dict(team_a=[2]),dict(team_a=[1000]),dict(date='2099-12-31'),dict(positions={'1':'fore'})]:
            with self.assertRaises(HTTPException): main.create_match(main.MatchIn(**{**body,**change}))
        with self.assertRaises(ValidationError): main.MatchIn(**{**body,'score_a':-1})
        with self.assertRaises(HTTPException): main.create_member(main.MemberIn(name=self.data['members'][0]['name']))
        with patch.object(store,'rebuild',side_effect=RuntimeError('test rollback')):
            with self.assertRaises(RuntimeError): main.create_match(main.MatchIn(**body))
        self.assertEqual(main.dashboard()['total_matches'],29)
        main.create_match(main.MatchIn(**body))
        store.initialize()
        self.assertEqual(main.dashboard()['total_matches'],30)
        self.assertNotEqual(main.dashboard()['updated_at'],self.data['updated_at'])
        self.assertEqual(len(main.dashboard()['members']),8)
if __name__ == '__main__':
    unittest.main(verbosity=2)
