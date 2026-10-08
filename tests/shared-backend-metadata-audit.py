"""Audit Studio-only authoring changes without modifying the source fixtures."""
import base64
from copy import deepcopy
import hashlib
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/authoring"))
from peepshow_authoring.protocol import ServiceRequest, ProtocolError
from peepshow_authoring.service import AuthoringService


class SharedMetadataAudit(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "audit.peepproj"
        shutil.copytree(ROOT / "examples/authoring/native_v2_lobby_garden_integration.peepproj", self.path)
        self.service = AuthoringService()
        self.revision = 0
        self.loaded = self.call("project.load", path=str(self.path))
        self.assertTrue(self.loaded["valid"], self.loaded["issues"])

    def call(self, operation, **params):
        if operation != "project.load":
            params["project_revision"] = self.revision
        result = self.service.handle(ServiceRequest("metadata-audit", operation, params))
        self.revision = result.get("project_revision", self.revision)
        return result

    def edit(self, command):
        return self.call("project.apply_commands", commands=[command])

    def build(self):
        return base64.b64decode(self.call("project.build_package")["package"]["blob_base64"])

    def test_animation_name_history_persistence_and_identical_export(self):
        original = deepcopy(self.loaded["document"])
        clip = deepcopy(original["animations"][0])
        initial = self.build()
        named = {**clip, "display_name": "Garden four-frame animation"}
        changed = self.edit({"kind": "animation.upsert", "animation": named})
        expected = deepcopy(original)
        expected["animations"][0] = named
        self.assertEqual(expected, changed["document"], "Only the requested name may change")
        self.assertEqual(initial, self.build())
        undone = self.call("project.undo")
        self.assertEqual(original, undone["document"])
        redone = self.call("project.redo")
        self.assertEqual(expected, redone["document"])
        self.call("project.save")
        reopened = self.call("project.load", path=str(self.path))
        self.assertEqual(expected, reopened["document"])
        self.assertEqual(initial, self.build())
        self.edit({"kind": "animation.upsert", "animation": clip})
        self.assertEqual(initial, self.build())
        print(f"Animation metadata: identical public exports, {len(initial)} bytes, SHA-256 {hashlib.sha256(initial).hexdigest()}")

    def test_animation_name_validation(self):
        clip = deepcopy(self.loaded["document"]["animations"][0])
        self.edit({"kind": "animation.upsert", "animation": {**clip, "display_name": "N" * 64}})
        for name in ("", "N" * 65, None, 123):
            with self.subTest(name=name), self.assertRaises(ProtocolError):
                self.edit({"kind": "animation.upsert", "animation": {**clip, "display_name": name}})

    def test_timer_node_layout_history_persistence_and_identical_export(self):
        original = deepcopy(self.loaded["document"])
        scene = next(scene for scene in original["scenes"] if scene.get("event_bindings"))
        binding = next(binding for binding in scene["event_bindings"] if binding["event_type"] == "time.scene_elapsed")
        initial = self.build()
        command = {"kind": "editor.state_graph.set_node_position", "scene_id": scene["scene_id"],
                   "node_id": "timer-" + binding["binding_id"], "x": 321, "y": -87}
        changed = self.edit(command)
        self.assertEqual(original["scenes"], changed["document"]["scenes"])
        self.assertEqual(initial, self.build())
        self.assertEqual(original, self.call("project.undo")["document"])
        self.assertEqual(changed["document"], self.call("project.redo")["document"])
        self.call("project.save")
        self.assertEqual(changed["document"], self.call("project.load", path=str(self.path))["document"])
        self.assertEqual(initial, self.build())
        print("Timer layout: undo/redo, save/reopen and byte-identical public export passed")


if __name__ == "__main__":
    unittest.main()
