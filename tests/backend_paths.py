"""Shared checkout resolution for Studio's backend integration tests."""
import os
from pathlib import Path

STUDIO = Path(__file__).resolve().parents[1]
ROOT = Path(os.environ.get("PEEPSHOW_FIRMWARE_ROOT") or STUDIO.parent / "PeepOS").resolve()
