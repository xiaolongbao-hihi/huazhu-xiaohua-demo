"""Validate release navigation, packaged dependencies and data status labels."""
from pathlib import Path
import hashlib
import json
import unittest
from zipfile import ZipFile

ROOT=Path(__file__).resolve().parents[1]
PROJECT=ROOT.parent
MANIFEST=json.loads((ROOT/'data/datasets-manifest.json').read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()

class OrganizationTests(unittest.TestCase):
    def test_registry_paths_and_hashes(self):
        self.assertEqual(len(MANIFEST['datasets']),9)
        for d in MANIFEST['datasets']:
            self.assertEqual(sha(ROOT/d['path']),d['sha256'])
            if d['builder']:self.assertTrue((ROOT/d['builder']).is_file())
        for p in MANIFEST['supporting_files']:self.assertTrue((ROOT/p).is_file())

    def test_counts_match_actual_files(self):
        for d in MANIFEST['datasets']:
            obj=json.loads((ROOT/d['path']).read_text())
            key={'client_research':'records','member_profiles':'members','member_ledger':'events',
                'interaction_events':'events','interaction_fixtures':'events'}.get(d['dataset_id'])
            if d['dataset_id']=='care_policy':self.assertEqual(d['record_count'],1)
            elif d['dataset_id']=='member2_catalogue':
                self.assertEqual(d['record_count'],{k:len(obj[k]) for k in d['record_count']})
            else:self.assertEqual(d['record_count'],len(obj[key] if key else obj))

    def test_integration_status_is_not_overclaimed(self):
        ds={d['dataset_id']:d for d in MANIFEST['datasets']}
        self.assertEqual(ds['member_profiles']['integration_status'],'connected_to_demo')
        self.assertEqual(ds['member2_catalogue']['integration_status'],'connected_to_demo')
        self.assertEqual(ds['interaction_events']['integration_status'],'connected_to_demo')
        self.assertFalse(MANIFEST['production_database']);self.assertFalse(MANIFEST['model_connected'])

    def test_demo_compatibility_copies_identical(self):
        expected=sha(ROOT/'dist/Huazhu_Xiaohua_V2.html')
        for p in ['output/demo/Xiaohua_Demo.html','output/knowledge/Xiaohua_Member2_KB_Demo.html','Huazhu_Xiaohua_V2.html']:
            self.assertEqual(sha(PROJECT/p),expected)
        text=(PROJECT/'output/demo/Xiaohua_Demo.html').read_text()
        self.assertNotIn('<script src=',text)
        self.assertNotIn('<link rel="stylesheet" href="style.css">',text)

    def test_source_archive_includes_required_build_sources(self):
        with ZipFile(PROJECT/'output/release/Xiaohua_Organized_Source.zip') as z:
            names=set(z.namelist())
            self.assertIsNone(z.testzip())
            for p in ['Huazhu_Xiaohua_V2/src/core.js','Huazhu_Xiaohua_V2/organize_project.py',
                'Huazhu_Xiaohua_V2/data/datasets-manifest.json','output/demo/Xiaohua_Demo.html',
                'MKT6013_procedure_documents/MKT6013 CRM Project 2 Plan-v2.docx',
                'Huazhu_Xiaohua_V2/inputs/MKT6013 CRM Project 2 Plan member 2.docx',
                'Huazhu_Xiaohua_V2/knowledge/sources/Member2_Plan_v2.docx','README.md']:
                self.assertIn(p,names)
            self.assertFalse(any(p.startswith('runtime/') for p in names))
            self.assertFalse(any('/.local/' in p or p.split('/')[-1].startswith('.env') for p in names))

    def test_launchers_and_archive(self):
        for p in ['Start_Xiaohua.command','Open_Xiaohua_Demo.command','Rebuild_Xiaohua.command']:
            self.assertTrue((PROJECT/p).is_file())
        self.assertTrue((PROJECT/'previous_versions/before-project-organization').is_dir())

if __name__=='__main__':unittest.main(verbosity=2)
