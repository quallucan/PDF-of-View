import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from flow import ORDER, GATES, replay, step


class Lifecycle(unittest.TestCase):
    def test_all_transitions_and_locks(self):
        s = dict.fromkeys(ORDER,'ready')
        for u in ORDER:
            for other in ORDER:
                if u != other:
                    with self.assertRaises(ValueError): step(s,other,'begin')
            if u in GATES:
                with self.assertRaises(ValueError): step(s,u,'approve')
                for a in ['request','decline','request','approve']: step(s,u,a)
            else:
                with self.assertRaises(ValueError): step(s,u,'accept')
                for a in ['begin','submit','reject','begin','submit','accept']: step(s,u,a)
        self.assertEqual(set(s.values()),{'done'})

    def test_rewind_invalidates_intervening_gates(self):
        s = dict.fromkeys(ORDER,'done'); s.update(GF='changes',V1='ready',GR='ready')
        step(s,'GF','return:BE2'); self.assertEqual(s['BE2'],'fix');self.assertEqual(s['GB'],'ready'); self.assertEqual(s['BE1'],'done')
        with self.assertRaises(ValueError):step(s,'FE1','begin')

    def test_cli_restart_and_tamper_detection(self):
        with tempfile.TemporaryDirectory() as d:
            r=Path(d);script=r/'flow.py';shutil.copyfile(Path(__file__).with_name('flow.py'),script)
            def cli(*a):return subprocess.run([sys.executable,str(script),*a],capture_output=True,text=True)
            self.assertNotEqual(cli('check','B09','begin').returncode,0)
            self.assertNotEqual(cli('record','P0','begin','missing.md').returncode,0)
            (r/'records').mkdir();note=r/'records'/'example.md';note.write_text('test-only baseline');self.assertEqual(cli('record','P0','begin',note.name).returncode,0)
            self.assertEqual(json.loads(cli('status').stdout)['state']['P0'],'working');note.write_text('modified');self.assertNotEqual(cli('status').returncode,0)

if __name__=='__main__': unittest.main()
