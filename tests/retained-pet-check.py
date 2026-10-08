"""Public-service checks of the unchanged API 64 reference, using temporary copies."""
import base64
from copy import deepcopy
import hashlib
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'tools/authoring'))
from peepshow_authoring.protocol import ServiceRequest
from peepshow_authoring.service import AuthoringService

SOURCE = ROOT / 'build/retained_pet_hardware/pet.peepproj'
DIGEST = '178e1fa63f0be0f0aa81a339d05dace4964849e212ef709b0c396107c75883ca'


class RetainedPetTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / 'pet.peepproj'
        shutil.copytree(SOURCE, self.path)
        self.service = AuthoringService()
        self.revision = self.preview_revision = 0
        self.loaded = self.call('project.load', path=str(self.path))
        self.assertTrue(self.loaded['valid'], self.loaded['issues'])

    def call(self, operation, **params):
        if operation not in ('service.hello', 'project.load'):
            params['project_revision'] = self.revision
        if operation in ('project.preview_input', 'project.preview_advance', 'project.preview_suspend', 'project.preview_resume'):
            params['preview_revision'] = self.preview_revision
        result = self.service.handle(ServiceRequest('studio-retained', operation, params))
        self.revision = result.get('project_revision', self.revision)
        self.preview_revision = result.get('preview_revision', self.preview_revision)
        return result

    def press(self, source):
        return self.call('project.preview_input', logical_source=source)

    def test_scene_return_shell_resume_and_reset(self):
        healthy = self.call('project.preview_reset', scene_id='pet')
        bad = self.press('BUTTON_R')
        states = {m['machine_id']: m['state_id'] for m in bad['machines']}
        self.assertEqual((states['mood'], states['hunger'], states['hygiene']), ('sad', 'hungry', 'dirty'))
        self.call('project.preview_advance', elapsed_ms=717)
        local = self.press('JOY_UP')
        self.assertEqual('local', local['scene']['scene_id'])
        self.assertEqual(0, local['variables']['local_value'])
        self.assertEqual(1, self.press('BUTTON_A')['variables']['local_value'])
        self.call('project.preview_suspend')
        self.call('project.preview_advance', elapsed_ms=10000)
        self.assertEqual(1, self.call('project.preview_resume')['variables']['local_value'])
        returned = self.press('BUTTON_B')
        self.assertEqual('pet', returned['scene']['scene_id'])
        self.assertEqual(states, {m['machine_id']: m['state_id'] for m in returned['machines']})
        pet = next(o for o in returned['objects'] if o['object_id'] == 'happy_indicator')
        self.assertEqual('pet.dirty', pet['playback']['animation_ref'])
        self.assertEqual(0, pet['playback']['phase_index'])
        self.assertTrue(returned['flowchart_execution']['trace'])
        self.assertEqual(0, self.press('JOY_UP')['variables']['local_value'])
        reset = self.call('project.preview_reset', scene_id='pet')
        self.assertEqual({m['machine_id']: m['state_id'] for m in healthy['machines']},
                         {m['machine_id']: m['state_id'] for m in reset['machines']})

    def test_controls_undo_redo_save_reopen_and_export(self):
        hello = self.call('service.hello')
        self.assertEqual(64, hello['service_api_version'])
        graph = next(s for s in self.loaded['document']['scenes'] if s['scene_id'] == 'pet')['machine_logic']
        for field in ('retain_state', 'scene_activated'):
            self.assertTrue(hello['scene_machines'][field]['export'])
            changed = deepcopy(graph)
            if field == 'retain_state':
                next(m for m in changed['machines'] if m['machine_id'] == 'mood')['retain_state'] = False
            else:
                changed.pop('scene_activated')
            self.call('project.apply_commands', commands=[dict(kind='scene.machines.set', scene_id='pet', machine_logic=changed)])
            self.call('project.undo')
            self.call('project.redo')
            self.call('project.undo')
        self.call('project.save')
        loaded = self.call('project.load', path=str(self.path))
        self.assertEqual(graph, next(s for s in loaded['document']['scenes'] if s['scene_id'] == 'pet')['machine_logic'])
        self.assertEqual([], loaded['build_issues'])
        self.assertTrue(all(cap['export_ready'] for cap in loaded['scene_capabilities'].values()))
        result = self.call('project.build_package')
        blob = base64.b64decode(result['package']['blob_base64'])
        self.assertEqual(17888, len(blob))
        self.assertEqual(DIGEST, hashlib.sha256(blob).hexdigest())


if __name__ == '__main__':
    unittest.main()
