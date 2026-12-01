#!/usr/bin/env python3
"""delegate.py - run one task through Antigravity CLI (agy) or Codex CLI (model slug "codex:<model>[:<effort>]") with routing, scope checks and fallback.

Usage (from the repository root):
    py tools/delegate.py run   production/gemini/examples/doc-review.task.json
    py tools/delegate.py plan  production/gemini/examples/doc-review.task.json   (dry run: prints the prompt and the model chain)
    py tools/delegate.py selftest

What it does for a task file (JSON):
  1. Looks the task type up in production/gemini/task-types.json and gets the model chain.
  2. Writes a prompt file with strict file rules (what may be read, the ONLY files that may be written).
  3. Takes a snapshot of every changed or untracked file (hashes), runs agy headless with the first
     model, then takes a second snapshot: any change outside the allowed files is reported as UNEXPECTED.
  4. If the model fails (quota error, timeout, no output), tries the next model of the chain.
  5. If every model fails, prints FALLBACK_TO_CLAUDE: the caller (Claude) must do the task itself.
  6. Runs the checks listed in the task file and writes RESULT.json next to the log.

Nothing here makes a design decision. The caller always verifies the result (see the claude_check
field of the task type). Standard library only.
"""
import argparse
import fnmatch
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
ROUTES = REPO / "production" / "gemini" / "task-types.json"
RUNS = REPO / "production" / "gemini" / "runs"
MAX_HASH_BYTES = 20 * 1024 * 1024


# ----------------------------------------------------------------------------- helpers

def find_agy():
    """Return the path of agy.exe (AGY_PATH, the default install folder, or PATH), or None."""
    env = os.environ.get("AGY_PATH")
    if env and Path(env).exists():
        return env
    local = os.environ.get("LOCALAPPDATA")
    if local:
        cand = Path(local) / "agy" / "bin" / "agy.exe"
        if cand.exists():
            return str(cand)
    return shutil.which("agy")


def find_codex():
    """Return the path of the Codex CLI (CODEX_PATH or PATH), or None."""
    env = os.environ.get("CODEX_PATH")
    if env and Path(env).exists():
        return env
    return shutil.which("codex")


def codex_parts(model):
    """'codex:<model>:<effort>' -> (model, effort); the effort is optional ('codex:gpt-6.1-sol' uses the user config)."""
    parts = model.split(":")
    return parts[1], (parts[2] if len(parts) > 2 else None)


def sha256_file(path):
    """SHA-256 of a file, or '<big>' for files above MAX_HASH_BYTES (size is compared instead)."""
    if path.stat().st_size > MAX_HASH_BYTES:
        return "<big:%d>" % path.stat().st_size
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def snapshot(repo):
    """Map of every modified or untracked (not ignored) file to its hash, as git sees them."""
    out = subprocess.run(["git", "ls-files", "-m", "-o", "--exclude-standard"], cwd=repo,
                         capture_output=True, text=True, encoding="utf-8", errors="replace").stdout
    snap = {}
    for rel in out.splitlines():
        rel = rel.strip().replace("\\", "/")
        if not rel:
            continue
        p = repo / rel
        snap[rel] = sha256_file(p) if p.is_file() else "<missing>"
    return snap


def changed_files(before, after):
    """Files whose hash differs between two snapshots (new, removed or modified), sorted."""
    return sorted(f for f in set(before) | set(after) if before.get(f) != after.get(f))


def allowed(path, patterns):
    """True if the posix-style relative path matches one of the glob patterns (a trailing '/' means a folder)."""
    path = path.replace("\\", "/")
    for pat in patterns:
        pat = pat.replace("\\", "/")
        if pat.endswith("/"):
            if path.startswith(pat):
                return True
        elif fnmatch.fnmatch(path, pat):
            return True
    return False


def extract_fenced(text):
    """Contents of the first fenced code block of a text, or None."""
    m = re.search(r"```[a-zA-Z]*\n(.*?)```", text, re.S)
    return m.group(1).strip() if m else None


def load_routes():
    with open(ROUTES, encoding="utf-8") as f:
        return json.load(f)


def build_prompt(task, ttype, defaults):
    """Prompt text with the strict file rules, built from the task file and the task type."""
    forbidden = list(task.get("forbidden_read", [])) + list(ttype.get("forbidden_read", []))
    writes = list(task.get("deliverables", [])) + list(task.get("write", []))
    lines = ["# Task %s (%s)" % (task["id"], task["type"]), "", "## Rules (read first)",
             "- You may READ only: " + (", ".join(task.get("read", [])) or "the files named in the task."),
             ]
    if forbidden:
        lines.append("- You must NOT read anything in: " + ", ".join(forbidden) + " (you must judge independently).")
    lines += ["- You may WRITE only: " + ", ".join(writes) + ".",
              "- Do NOT edit, move, rename or delete any other file. Do not run shell commands that change other files.",
              "- Do not invent values. If something is missing or unclear, say so in the output instead of guessing.",
              "- If you cannot write a deliverable file, print its full content in your final reply inside one fenced code block.",
              "", "## Task", task["instruction"].strip(), ""]
    if task.get("output_format"):
        lines += ["## Output format", task["output_format"].strip(), ""]
    lines += ["## When you finish", "Reply in a few lines: the files you wrote, counts, and anything you are not sure of. "
              "Do not claim a step you did not run."]
    return "\n".join(lines) + "\n"


def run_check(check, repo):
    """Run one check; return (ok, message)."""
    kind = check["type"]
    if kind == "exists":
        ok = (repo / check["path"]).exists()
        return ok, "exists %s: %s" % (check["path"], ok)
    if kind == "json_valid":
        try:
            with open(repo / check["path"], encoding="utf-8") as f:
                json.load(f)
            return True, "json_valid %s: True" % check["path"]
        except Exception as e:  # noqa: BLE001 - report any parse problem
            return False, "json_valid %s: %s" % (check["path"], e)
    if kind == "cmd":
        r = subprocess.run(check["cmd"], cwd=repo, capture_output=True, text=True, encoding="utf-8", errors="replace")
        ok = r.returncode == check.get("expect_exit", 0)
        return ok, "cmd %s: exit %d %s" % (" ".join(check["cmd"]), r.returncode, (r.stdout + r.stderr).strip()[:200])
    return False, "unknown check type %s" % kind


# ----------------------------------------------------------------------------- main run

def run_task(task_path, dry):
    repo = REPO
    task = json.load(open(task_path, encoding="utf-8"))
    routes = load_routes()
    ttype = routes["task_types"].get(task["type"])
    if ttype is None:
        print("ERROR unknown task type %s" % task["type"])
        return 2
    if "steps" in ttype:
        print("ERROR task type %s has steps: run each step as its own task file (plan, then implement)." % task["type"])
        return 2
    chain = [task["model"]] if task.get("model") else list(ttype["model_chain"])
    for m in chain:
        if m in ttype.get("never_models", []):
            print("ERROR model %s is forbidden for task type %s" % (m, task["type"]))
            return 2
    timeout = int(task.get("timeout_minutes", ttype.get("timeout_minutes", routes["defaults"]["timeout_minutes"])))
    run_dir = RUNS / task["id"]
    run_rel = run_dir.relative_to(repo).as_posix() + "/"
    prompt = build_prompt(task, ttype, routes["defaults"])
    if dry:
        print("MODEL CHAIN: %s  TIMEOUT: %d min\n--- PROMPT ---\n%s" % (chain, timeout, prompt))
        return 0
    agy = find_agy()
    codex = find_codex()
    result = {"id": task["id"], "type": task["type"], "attempts": [], "status": "FALLBACK_TO_CLAUDE"}
    chain = [m for m in chain if (m.startswith("codex:") and codex) or (not m.startswith("codex:") and agy)]
    if not chain:
        result["note"] = "no engine found for the model chain (agy / codex)"
        print("FALLBACK_TO_CLAUDE (no engine found: agy or codex missing)")
        return 3
    run_dir.mkdir(parents=True, exist_ok=True)
    prompt_file = run_dir / "PROMPT.md"
    prompt_file.write_text(prompt, encoding="utf-8")
    patterns = list(task.get("deliverables", [])) + list(task.get("write", [])) + [run_rel]
    markers = routes["defaults"]["quota_error_markers"]
    instruction = "Read %s and do exactly what it says. Follow its file rules strictly." % prompt_file.relative_to(repo).as_posix()
    before = snapshot(repo)
    for model in chain:
        t0 = time.time()
        attempt = {"model": model}
        is_codex = model.startswith("codex:")
        try:
            if is_codex:
                cmodel, effort = codex_parts(model)
                last_msg = run_dir / ("codex-%s.last.txt" % cmodel.replace("/", "_"))
                cmd = [codex, "exec", "-m", cmodel, "-s", "workspace-write", "-C", str(repo), "-o", str(last_msg)]
                if effort:
                    cmd += ["-c", 'model_reasoning_effort="%s"' % effort]
                cmd += ["--skip-git-repo-check", instruction]
            else:
                cmd = [agy, "-p", instruction, "--model", model, "--dangerously-skip-permissions",
                       "--print-timeout", "%ds" % (timeout * 60)]
            r = subprocess.run(cmd, cwd=repo, capture_output=True, text=True, encoding="utf-8", errors="replace",
                               stdin=subprocess.DEVNULL, timeout=timeout * 60 + 120)
            out = (r.stdout or "") + "\n" + (r.stderr or "")
            if is_codex and last_msg.exists():
                out += "\n" + last_msg.read_text(encoding="utf-8", errors="replace")
            attempt["exit"] = r.returncode
        except subprocess.TimeoutExpired:
            out = ""
            attempt["exit"] = "timeout"
        attempt["seconds"] = int(time.time() - t0)
        (run_dir / ("%s-%s.log" % ("codex" if model.startswith("codex:") else "agy", model.replace(":", "_").replace("/", "_")))).write_text(out, encoding="utf-8")
        missing = [d for d in task.get("deliverables", []) if not (repo / d).exists()]
        if missing and len(task.get("deliverables", [])) == 1 and attempt["exit"] == 0:
            block = extract_fenced(out)
            if block:
                (repo / missing[0]).parent.mkdir(parents=True, exist_ok=True)
                (repo / missing[0]).write_text(block + "\n", encoding="utf-8")
                attempt["recovered_from_log"] = missing[0]
                missing = []
        attempt["quota_error"] = any(k in out.lower() for k in markers)
        attempt["ok"] = attempt["exit"] == 0 and not missing
        result["attempts"].append(attempt)
        if attempt["ok"]:
            result["status"] = "OK"
            result["model_used"] = model
            break
    after = snapshot(repo)
    changed = changed_files(before, after)
    result["changed_files"] = changed
    result["unexpected_changes"] = [f for f in changed if not allowed(f, patterns)]
    checks = []
    if result["status"] == "OK":
        for c in task.get("checks", []):
            ok, msg = run_check(c, repo)
            checks.append({"ok": ok, "message": msg})
        if any(not c["ok"] for c in checks):
            result["status"] = "CHECK_FAILED"
    result["checks"] = checks
    if result["unexpected_changes"]:
        result["status"] = "UNEXPECTED_CHANGES"
    (run_dir / "RESULT.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    print("STATUS: %s" % result["status"])
    print("MODEL: %s" % result.get("model_used", "none"))
    print("ATTEMPTS: %s" % json.dumps([(a["model"], a["exit"], a["seconds"]) for a in result["attempts"]]))
    print("CHANGED: %s" % ", ".join(changed))
    if result["unexpected_changes"]:
        print("UNEXPECTED: %s  (review with git and undo if wrong)" % ", ".join(result["unexpected_changes"]))
    for c in checks:
        print("CHECK %s: %s" % ("PASS" if c["ok"] else "FAIL", c["message"]))
    if result["status"] == "FALLBACK_TO_CLAUDE":
        print("FALLBACK_TO_CLAUDE: every model of the chain failed. Do the task with Claude.")
        return 3
    return 0 if result["status"] == "OK" else 1


def selftest():
    """Small checks of the pure helpers; exits non-zero on failure."""
    assert allowed("a/b/c.json", ["a/b/c.json"])
    assert allowed("a/b/scratch/x.py", ["a/b/scratch/"])
    assert allowed("a/b/scratch-x/y.py", ["a/b/scratch-*/*"])
    assert not allowed("a/other.txt", ["a/b/c.json", "a/b/scratch/"])
    assert changed_files({"a": "1", "b": "2"}, {"a": "1", "b": "3", "c": "4"}) == ["b", "c"]
    assert changed_files({"a": "1"}, {}) == ["a"]
    assert extract_fenced("x\n```json\n{\"k\": 1}\n```\ny") == '{"k": 1}'
    assert extract_fenced("no block") is None
    ok, _ = run_check({"type": "cmd", "cmd": [sys.executable, "-c", "raise SystemExit(0)"]}, REPO)
    assert ok
    ok, _ = run_check({"type": "cmd", "cmd": [sys.executable, "-c", "raise SystemExit(2)"]}, REPO)
    assert not ok
    routes = load_routes()
    for name, t in routes["task_types"].items():
        chains = [t.get("model_chain")] if "steps" not in t else [s["model_chain"] for s in t["steps"]]
        for chain in chains:
            assert chain, name
            for m in chain:
                assert m not in t.get("never_models", []), (name, m)
    print("selftest OK (%d task types)" % len(routes["task_types"]))
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["run", "plan", "selftest"])
    ap.add_argument("task", nargs="?")
    a = ap.parse_args()
    if a.command == "selftest":
        return selftest()
    if not a.task:
        ap.error("a task file is required")
    return run_task(a.task, dry=(a.command == "plan"))


if __name__ == "__main__":
    sys.exit(main())
