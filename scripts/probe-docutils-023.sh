#!/bin/bash
# 0017/0048 docutils compatibility probe mechanics.
#
# Decision 0048 pins docutils 0.23.2 with MyST-Parser 5.2.1 (whose metadata
# now allows docutils >=0.20,<0.24) after the 2026-12 security advisories.
# This manual probe re-installs the exact pinned docutils with --no-deps in
# an isolated venv and runs the converter + real Sphinx-build suites so the
# engine trio compatibility remains independently checkable for future pins.
# It is NOT a push gate.
set -euo pipefail

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
PYTHON=${PYTHON:-python3.14}
WORK=$(mktemp -d "${TMPDIR:-/tmp}/scriptorium-docutils-probe.XXXXXX")
trap 'rm -rf "$WORK"' EXIT

"$PYTHON" -m venv "$WORK/venv"
"$WORK/venv/bin/python" -m pip install --no-cache-dir -r "$ROOT/backend/requirements.lock"
"$WORK/venv/bin/python" -m pip install --no-cache-dir --no-deps --upgrade "docutils==0.23.2"

"$WORK/venv/bin/python" - <<'PY'
import docutils
import myst_parser
import sphinx

print(
    f"probe versions: sphinx={sphinx.__version__} "
    f"docutils={docutils.__version__} myst-parser={myst_parser.__version__}"
)
if docutils.__version__ != "0.23.2":
    raise SystemExit(f"docutils probe did not install 0.23.2: {docutils.__version__}")
PY

cd "$ROOT"
"$WORK/venv/bin/python" -m pytest \
  backend/tests/test_roundtrip.py \
  backend/tests/test_sourcegen.py \
  backend/tests/test_theme_build.py \
  -W error -q
