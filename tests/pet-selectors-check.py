"""Public-service migration and regression checks for the Studio pet example."""
from copy import deepcopy
from pathlib import Path
import shutil
import base64
import hashlib
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/authoring"))
from peepshow_authoring.protocol import ServiceRequest, ProtocolError
from peepshow_authoring.service import AuthoringService

PROJECT = ROOT / "examples/authoring/native_v2_pet_machines.peepproj"


class Session:
    def __init__(self, path):
        self.service = AuthoringService()
        self.revision = self.preview_revision = 0
        self.result = self.call("project.load", path=str(path))
        assert self.result["valid"], self.result["issues"]

    def call(self, operation, **params):
        if operation not in ("service.hello", "project.load"):
            params["project_revision"] = self.revision
        if operation in ("project.preview_input", "project.preview_advance", "project.preview_suspend", "project.preview_resume"):
            params["preview_revision"] = self.preview_revision
        result = self.service.handle(ServiceRequest("studio-pet", operation, params))
        self.revision = result.get("project_revision", self.revision)
        self.preview_revision = result.get("preview_revision", self.preview_revision)
        return result


def migrate():
    session = Session(PROJECT)
    scene = session.result["document"]["scenes"][0]
    names = {f"pet.{name.lower()}": name for name in ("Happy", "Sad", "Hungry", "Dirty")}
    clips = session.result["document"]["animations"]
    session.call("project.apply_commands", commands=[{"kind": "animation.upsert", "animation": {
        **clip, "display_name": names[clip["animation_id"]]}} for clip in clips if clip["animation_id"] in names])
    if scene["machine_logic"].get("presentation_selectors"):
        session.call("project.save")
        return
    removed = {"sad_indicator", "hungry_indicator", "dirty_indicator"}
    logic = deepcopy(scene["machine_logic"])
    for machine in logic["machines"]:
        machine["object_writes"] = [write for write in machine["object_writes"] if write["object_ref"] not in removed]
    selectors = [{"selector_id": "pet_appearance", "object_ref": "happy_indicator", "rules": [
        {"when": {"machine_ref": "hygiene", "state_ref": "dirty"}, "animation_ref": "pet.dirty"},
        {"when": {"machine_ref": "hunger", "state_ref": "hungry"}, "animation_ref": "pet.hungry"},
        {"when": {"machine_ref": "mood", "state_ref": "sad"}, "animation_ref": "pet.sad"},
        {"animation_ref": "pet.happy"}]}]
    commands = [{"kind": "object.delete", "scene_id": "pet", "object_id": name} for name in sorted(removed)]
    commands += [
        {"kind": "scene.machines.set", "scene_id": "pet", "machine_logic": logic},
        {"kind": "object.rename", "scene_id": "pet", "object_id": "happy_indicator", "display_name": "Pet"},
        {"kind": "scene.presentation_selectors.set", "scene_id": "pet", "selectors": selectors},
    ]
    result = session.call("project.apply_commands", commands=commands)
    assert result["valid"], result["issues"]
    session.call("project.save")


class PetSelectorsTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "pet.peepproj"
        shutil.copytree(PROJECT, self.path)
        self.h = Session(self.path)

    def pet(self, snapshot):
        objects = [obj for obj in snapshot["objects"] if obj["object_id"] == "happy_indicator"]
        self.assertEqual(1, len(objects))
        return objects[0]["playback"]

    def test_priority_restart_and_continuity(self):
        h = self.h
        reset = h.call("project.preview_reset", scene_id="pet")
        self.assertEqual("pet.happy", self.pet(reset)["animation_ref"])
        for button, clip in (("R", "dirty"), ("L", "hungry"), ("A", "sad"), ("B", "happy")):
            result = h.call("project.preview_input", logical_source=f"BUTTON_{button}")
            self.assertEqual(f"pet.{clip}", self.pet(result)["animation_ref"])
            self.assertEqual(0, self.pet(result)["phase_index"])
            h.call("project.preview_advance", elapsed_ms=707)
        h.call("project.preview_input", logical_source="BUTTON_R")
        before = h.call("project.preview_advance", elapsed_ms=951)
        after = h.call("project.preview_input", logical_source="BUTTON_A")
        self.assertEqual(self.pet(before), self.pet(after))
        h.call("project.preview_suspend")
        h.call("project.preview_advance", elapsed_ms=10000)
        resumed = h.call("project.preview_resume")
        self.assertEqual(self.pet(after), self.pet(resumed))

    def test_corrected_art_and_layout(self):
        from PIL import Image
        scene = self.h.result["document"]["scenes"][0]
        objects = scene["objects"]
        pet = next(obj for obj in objects if obj["kind"] == "sprite")
        self.assertEqual((82, 80, 43, 4), (pet["width"], pet["height"], pet["defaults"]["x"], pet["defaults"]["y"]))
        self.assertFalse({"title", "shell"} & {obj["object_id"] for obj in objects})
        for obj in objects:
            if obj["kind"] == "text":
                self.assertGreaterEqual(obj["defaults"]["y"], 94)
                self.assertLessEqual(obj["defaults"]["y"] + obj["height"], 144)
        with Image.open(self.path / "assets/pet_states_fixed.png") as source, Image.open(self.path / "assets/pet_states_fixed_2x.png") as imported:
            expected = source.convert("RGBA").resize((656, 80), Image.Resampling.NEAREST)
            actual = imported.convert("RGBA")
            self.assertEqual(expected.getchannel("A").tobytes(), actual.getchannel("A").tobytes())
            before, after = expected.tobytes(), actual.tobytes()
            for offset in range(0, len(before), 4):
                if before[offset + 3]:
                    self.assertEqual(before[offset:offset + 4], after[offset:offset + 4])

    def test_public_edit_save_reopen_and_export_readiness(self):
        h = self.h
        hello = h.call("service.hello")
        self.assertTrue(hello["scene_machines"]["presentation_selectors"]["host_editing"])
        self.assertIn("scene.presentation_selectors.set", hello["scene_object_authoring"]["commands"])
        scene = h.result["document"]["scenes"][0]
        self.assertEqual(1, sum(obj["kind"] == "sprite" for obj in scene["objects"]))
        selectors = scene["machine_logic"]["presentation_selectors"]
        h.call("project.apply_commands", commands=[{"kind": "scene.presentation_selectors.clear", "scene_id": "pet"}])
        h.call("project.undo")
        h.call("project.redo")
        result = h.call("project.apply_commands", commands=[{"kind": "scene.presentation_selectors.set", "scene_id": "pet", "selectors": selectors}])
        self.assertEqual(scene["machine_logic"], result["document"]["scenes"][0]["machine_logic"])
        result = h.call("project.apply_commands", commands=[{"kind": "scene.machines.set", "scene_id": "pet", "machine_logic": scene["machine_logic"]}])
        self.assertEqual(selectors, result["document"]["scenes"][0]["machine_logic"]["presentation_selectors"])
        h.call("project.save")
        reopened = h.call("project.load", path=str(self.path))
        self.assertEqual(selectors, reopened["document"]["scenes"][0]["machine_logic"]["presentation_selectors"])
        if hello["scene_machines"].get("export") and hello["scene_machines"].get("export_profile"):
            self.assertEqual([], reopened["build_issues"])
            self.assertTrue(reopened["scene_capabilities"]["pet"]["export_ready"])
            package = h.call("project.build_package")["package"]
            blob = base64.b64decode(package["blob_base64"])
            self.assertEqual(16816, len(blob))
            self.assertEqual("5bd84e4dfc2fd4b0fe419253e26d50404845c0306ad57b85cb90c58ca15b7e86", hashlib.sha256(blob).hexdigest())
        else:
            self.assertIn("SCENE_MACHINES_EXPORT_UNSUPPORTED", [issue["code"] for issue in reopened["build_issues"]])
            with self.assertRaises(ProtocolError):
                h.call("project.build_package")


if __name__ == "__main__":
    if "--migrate" in sys.argv:
        migrate()
    else:
        unittest.main()
