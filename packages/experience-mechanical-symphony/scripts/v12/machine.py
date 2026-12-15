"""Dimensions and driver rate for the V12."""

from functools import partial
import json
from pathlib import Path
from types import SimpleNamespace

import turning

D = SimpleNamespace(**json.loads((Path(__file__).parents[2] / "src/pieces/v12/dimensions.json").read_text()))
M = D.scale
Mesh = partial(turning.Mesh, scale=M)
attach = partial(turning.attach, scale=M)


def spin(obj, ratio=1, initial=0):
    # One mechanical revolution in 120 frames at the editorial speed of 1/4.
    turning.drive(obj, "rotation_euler", 1, f"-({initial} + (frame - 1)*pi*{ratio}/60)")
