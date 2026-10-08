"""Studio round trips of OS-authored benches; source generators only, public export."""
import base64
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[3]
STUDIO = ROOT / 'tools/peep-studio'
sys.path.insert(0, str(ROOT / 'tools/authoring'))
from build_object_effect_fixture import source as effects_source
from build_machine_calendar_fixture import source as calendar_source
from build_machine_periodic_fixture import source as periodic_source
from peepshow_authoring.protocol import ServiceRequest
from peepshow_authoring.service import AuthoringService


class MachineFeaturesTests(unittest.TestCase):
    def open_fixture(self, generator):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / 'fixture.peepproj'
        generator(self.path)
        self.service = AuthoringService()
        self.revision = self.preview_revision = 0
        self.loaded = self.call('project.load', path=str(self.path))
        self.assertTrue(self.loaded['valid'], self.loaded['issues'])
        self.hello = self.call('service.hello')
        self.assertGreaterEqual(self.hello['service_api_version'], 70)

    def call(self, operation, **params):
        if operation not in ('service.hello', 'project.load'):
            params['project_revision'] = self.revision
        if operation in ('project.preview_input', 'project.preview_advance', 'project.preview_suspend', 'project.preview_resume', 'project.preview_set_local_time'):
            params['preview_revision'] = self.preview_revision
        result = self.service.handle(ServiceRequest('studio-features', operation, params))
        self.revision = result.get('project_revision', self.revision)
        self.preview_revision = result.get('preview_revision', self.preview_revision)
        return result

    def press(self, source):
        return self.call('project.preview_input', logical_source=source)

    def advance(self, ms):
        return self.call('project.preview_advance', elapsed_ms=ms)

    def round_trip(self, scene_id, commands):
        original = deepcopy(self.loaded['document'])
        edited = self.call('project.apply_commands', commands=commands)['document']
        self.assertNotEqual(original, edited)
        self.assertEqual(original, self.call('project.undo')['document'])
        self.assertEqual(edited, self.call('project.redo')['document'])
        self.call('project.save')
        self.assertEqual(edited, self.call('project.load', path=str(self.path))['document'])
        # Restore through public commands without changing the OS fixture's behavior.
        scene = next(s for s in original['scenes'] if s['scene_id'] == scene_id)
        self.call('project.apply_commands', commands=[
            dict(kind='event_binding.update', scene_id=scene_id, event_binding=b) for b in scene['event_bindings']
        ] + [dict(kind='scene.machines.set', scene_id=scene_id, machine_logic=scene['machine_logic'])])
        self.call('project.save')
        self.loaded = self.call('project.load', path=str(self.path))

    def export(self, name, size, digest):
        self.assertEqual([], self.loaded['build_issues'])
        payload = Path(self.temp.name) / 'readiness.json'
        payload.write_text(json.dumps([self.hello, self.loaded]), encoding='utf-8')
        subprocess.run(['node', '-e', "const fs=require('fs');const [hello,project]=JSON.parse(fs.readFileSync(process.argv[1],'utf8'));if(!require('./dist-test/src/exportReadiness.js').canBuildProject(hello,project))throw Error('Studio export disabled');", str(payload)], cwd=STUDIO, check=True)
        before = {str(p.relative_to(self.path)): p.read_bytes() for p in self.path.rglob('*') if p.is_file()}
        package = self.call('project.build_package')['package']
        blob = base64.b64decode(package['blob_base64'])
        self.assertEqual(size, len(blob))
        self.assertEqual(digest, hashlib.sha256(blob).hexdigest())
        self.assertEqual(before, {str(p.relative_to(self.path)): p.read_bytes() for p in self.path.rglob('*') if p.is_file()})
        output = STUDIO / 'dist/api70-shared-fixtures' / (name + '.egg')
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_bytes(blob)
        print(f'{output}: {len(blob)} bytes, SHA-256 {digest}')

    def test_effects(self):
        self.open_fixture(effects_source)
        scene = next(s for s in self.loaded['document']['scenes'] if s['scene_id'] == 'pet')
        graph = deepcopy(scene['machine_logic'])
        graph['routes'][0]['actions'][0]['duration_ms'] = 12000
        self.round_trip('pet', [dict(kind='scene.machines.set', scene_id='pet', machine_logic=graph)])
        self.call('project.preview_reset', scene_id='pet')
        self.press('BUTTON_A')
        self.advance(1000)
        self.call('project.preview_suspend')
        self.advance(20000)
        resumed = self.call('project.preview_resume')
        self.assertEqual(1000, resumed['object_effects'][0]['elapsed_ms'])
        self.press('BUTTON_B')
        self.assertEqual('running', next(m['state_id'] for m in self.advance(9000)['machines'] if m['machine_id'] == 'status'))
        self.assertEqual('done', next(m['state_id'] for m in self.advance(1000)['machines'] if m['machine_id'] == 'status'))
        self.press('BUTTON_A'); self.press('BUTTON_R')
        self.assertNotIn('object_effects', self.press('BUTTON_B'))
        self.export('effects', 16772, 'f3e1f0631c13a0113b25343c0f2f2b5fb3a8715bcc47825f8cf190eab95c2828')

    def test_calendar(self):
        self.open_fixture(calendar_source)
        scene = next(s for s in self.loaded['document']['scenes'] if s['scene_id'] == 'calendar')
        for mode, fields in [('daily', {}), ('today_offset', {'day_offset': 2}), ('next_occurrence', {}), ('next_weekday', {'weekday': 7}), ('weekly', {'weekdays': [7, 1]})]:
            binding = deepcopy(scene['event_bindings'][0])
            binding['configuration'] = dict(mode=mode, time_of_day_seconds=46800, **fields)
            self.round_trip('calendar', [dict(kind='event_binding.update', scene_id='calendar', event_binding=binding)])
        self.call('project.preview_reset', scene_id='calendar')
        self.call('project.preview_set_local_time', local_time='2026-09-27T12:59:40')
        self.call('project.preview_suspend'); self.advance(25000)
        resumed = self.call('project.preview_resume')
        self.assertEqual({'sunday_complete', 'weekly_complete'}, {m['state_id'] for m in resumed['machines'] if m['machine_id'] != 'input'})
        self.export('calendar', 2428, 'b4ccecf9dd454181ff2361472fcbf017b1ebdd1eb5db0c400d26426f98ec08bf')

    def test_periodic(self):
        self.open_fixture(periodic_source)
        scene = next(s for s in self.loaded['document']['scenes'] if s['scene_id'] == 'periodic')
        binding = deepcopy(scene['event_bindings'][0])
        binding['configuration']['delay_ms'] = 6000
        self.round_trip('periodic', [dict(kind='event_binding.update', scene_id='periodic', event_binding=binding)])
        self.call('project.preview_reset', scene_id='periodic')
        def count(snapshot):
            return next(m['state_id'] for m in snapshot['machines'] if m['machine_id'] == 'counter')
        self.assertEqual('count1', count(self.advance(5000)))
        self.advance(1000); self.press('BUTTON_A')
        self.assertEqual('count2', count(self.advance(4000)))
        self.press('BUTTON_B'); self.assertEqual('count2', count(self.advance(10000)))
        self.press('BUTTON_A'); self.advance(1000)
        self.call('project.preview_suspend'); self.advance(20000); self.call('project.preview_resume')
        self.assertEqual('count3', count(self.advance(4000)))
        self.advance(1000); self.press('BUTTON_L')
        self.assertEqual('count3', count(self.advance(4000)))
        self.assertEqual('count4', count(self.advance(1000)))
        self.press('BUTTON_R'); self.assertEqual('count0', count(self.press('BUTTON_A')))
        self.export('periodic', 4536, 'f9ed0904698b1090aa1e7495bced66185c6675f8b83c90c832c82ab8ed338533')

    def test_state_entry_periodic_without_explicit_controls(self):
        self.open_fixture(periodic_source)
        scene = next(s for s in self.loaded['document']['scenes'] if s['scene_id'] == 'periodic')
        binding = deepcopy(scene['event_bindings'][0])
        binding['event_type'] = 'time.state_entry_elapsed'
        binding['configuration'] = dict(delay_ms=5000, mode='periodic')
        graph = deepcopy(scene['machine_logic'])
        # Focused temporary test variant: state lifetime, not explicit control actions.
        for route in graph['routes']:
            if route['route_id'] in ('start', 'stop', 'restart'):
                route['actions'] = []
        commands = [dict(kind='event_binding.update', scene_id='periodic', event_binding=binding),
                    dict(kind='scene.machines.set', scene_id='periodic', machine_logic=graph)]
        self.round_trip('periodic', commands)
        self.call('project.apply_commands', commands=commands)
        self.call('project.preview_reset', scene_id='periodic')
        def count(snapshot):
            return next(m['state_id'] for m in snapshot['machines'] if m['machine_id'] == 'counter')
        self.assertEqual('count1', count(self.advance(5000)))
        self.assertEqual('count2', count(self.advance(5000)))
        self.advance(1000)
        self.call('project.preview_suspend'); self.advance(20000); self.call('project.preview_resume')
        self.assertEqual('count2', count(self.advance(3999)))
        self.assertEqual('count3', count(self.advance(1)))
        self.press('BUTTON_R'); self.assertEqual('count0', count(self.press('BUTTON_A')))
        self.assertEqual('count0', count(self.advance(4999)))
        self.assertEqual('count1', count(self.advance(1)))


if __name__ == '__main__':
    unittest.main()
