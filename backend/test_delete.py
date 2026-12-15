"""Deletion tests use temporary databases, never the club's live ledger."""
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

_boot = tempfile.TemporaryDirectory()
os.environ['DTM_DB_PATH'] = str(Path(_boot.name) / 'boot.db')
import main
import store
from fastapi import HTTPException


class DeleteTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        db = patch.object(store, 'DB_PATH', str(Path(tmp.name) / 'club.db'))
        db.start()
        self.addCleanup(db.stop)
        store.initialize()

    def test_delete_fifth_game_and_last_game_in_month(self):
        before = main.dashboard()
        players = [m['id'] for m in before['members'][:4]]
        details = [main.player_detail(p) for p in players]
        game = main.MatchIn(date='2001-03-01', kind='doubles', team_a=players[:2], team_b=players[2:],
                            score_a=6, score_b=2, positions={str(players[0]): 'fore'})
        ids = [main.create_match(game)['id'] for _ in range(5)]
        monthly = main.dashboard('2001-03')
        self.assertEqual({p['id'] for p in monthly['awards']['highest_rate']}, set(players[:2]))
        self.assertEqual(len(monthly['pairs']), 2)
        main.delete_match(ids[-1])
        monthly = main.dashboard('2001-03')
        self.assertEqual(monthly['awards']['mvp'], [])
        self.assertEqual(monthly['awards']['highest_rate'], [])
        self.assertEqual(monthly['pairs'], [])
        self.assertEqual({p['id'] for p in monthly['awards']['most_wins']}, set(players[:2]))
        self.assertEqual([p['points'] for p in monthly['rankings']], [12, 12, 0, 0])
        for mid in ids[:-1]:
            main.delete_match(mid)
        store.initialize()
        after = main.dashboard()
        for key in before.keys() - {'updated_at'}:
            self.assertEqual(before[key], after[key], key)
        self.assertEqual([main.player_detail(p) for p in players], details)
        empty = main.dashboard('2001-03')
        self.assertEqual(empty['rankings'], [])
        self.assertEqual(empty['awards'], dict(mvp=[], highest_rate=[], most_wins=[]))
        self.assertGreater(main.create_match(game)['id'], max(ids))

    def test_archived_deletion_persists_and_missing_is_non_destructive(self):
        before = main.dashboard()
        m = before['matches'][0]
        main.delete_match(m['id'])
        store.initialize()
        after = main.dashboard()
        self.assertEqual(after['matches'], before['matches'][1:])
        self.assertEqual(after['members'], before['members'])
        self.assertEqual(after['total_matches'], before['total_matches'] - 1)
        for mid in (m['id'], 2**64, -1):
            with self.assertRaises(HTTPException) as gone:
                main.delete_match(mid)
            self.assertEqual(gone.exception.status_code, 404)
        self.assertEqual(main.dashboard(), after)

    def test_failed_rebuild_rolls_back_deletion(self):
        before = main.dashboard()
        with patch.object(store, 'rebuild', side_effect=RuntimeError('interrupted rebuild')):
            with self.assertRaises(RuntimeError):
                main.delete_match(before['matches'][0]['id'])
        self.assertEqual(main.dashboard(), before)

    def test_existing_monthly_cache_is_migrated_once(self):
        before = main.dashboard()
        month = before['months'][0]
        expected = main.dashboard(month)['awards']
        with store.connection(write=True) as conn:
            conn.execute("DELETE FROM metadata WHERE key='monthly_rate_min_matches'")
            conn.execute('DELETE FROM rollups WHERE scope=?', (month,))
        store.initialize()
        self.assertEqual(main.dashboard(month)['awards'], expected)
        after = main.dashboard()
        for key in ['matches', 'members', 'rankings', 'awards', 'source']:
            self.assertEqual(before[key], after[key])
        store.initialize()
        self.assertEqual(main.dashboard()['updated_at'], after['updated_at'])


if __name__ == '__main__':
    unittest.main(verbosity=2)
