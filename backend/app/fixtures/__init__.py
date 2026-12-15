import json
from functools import lru_cache
from pathlib import Path


@lru_cache
def load_fixture(name: str):
    return json.loads(Path(__file__).with_name(name + ".json").read_text(encoding="utf-8"))

