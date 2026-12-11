#!/usr/bin/env python3
"""Telefone sem fio: runs one day of the experiment.

Usage: python3 -I scripts/run_day.py --repo OWNER/NAME [--force]

Each run:
  1. Clones `main` (shallow) and exports a plain copy (no .git) for the agents.
  2. Runs the Implementer (Sonnet), then the Architect (Opus), each in a sandbox.
  3. Collects diaries / sealed objective out of the tree, enforces role rules.
  4. Commits the day as a PR on `main` and merges it automatically.
  5. Publishes diary, spec, deviations, transcripts and metrics on `gh-pages`.

Day 31 runs the Judge instead and only publishes.
"""
import argparse
import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

HARNESS = Path(__file__).resolve().parent.parent
TOTAL = 30
MODELS = {
    "implementer": "claude-sonnet-5-5",
    "architect": "claude-opus-5-5",
    "judge": "claude-opus-5-5",
}
MAX_TURNS = {"implementer": 250, "architect": 100, "judge": 150}
TIMEOUT_MIN = {"implementer": 70, "architect": 35, "judge": 60}
DAY_DEADLINE_MIN = 115  # retries only start if they can still finish in time
ALLOWED_DOMAINS = [
    "registry.npmjs.org", "registry.yarnpkg.com",
    "pypi.org", "files.pythonhosted.org",
    "crates.io", "index.crates.io", "static.crates.io",
    "proxy.golang.org", "sum.golang.org",
]
DISALLOWED_TOOLS = [
    "WebSearch", "WebFetch", "CronCreate", "CronDelete", "CronList",
    "RemoteTrigger", "ScheduleWakeup", "PushNotification", "SendMessage",
    "ListAgents", "DesignSync", "EnterWorktree", "ExitWorktree",
]
CACHE_DIR = Path("/tmp/tsf-cache")
SECRET_PATTERNS = [
    r"gh[opsur]_[A-Za-z0-9]{30,}",
    r"github_pat_[A-Za-z0-9_]{30,}",
    r"sk-ant-[A-Za-z0-9_\-]{20,}",
    r"sk-[A-Za-z0-9]{40,}",
    r"AKIA[0-9A-Z]{16}",
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----",
    r"xox[abprs]-[A-Za-z0-9-]{10,}",
]
GLOBAL_IGNORE = HARNESS / "scripts" / "global_gitignore"
ATTRIBUTION_COMMIT = (
    "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>\n"
    "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
)
ATTRIBUTION_PR = "🤖 Generated with [Claude Code](https://claude.com/claude-code)"
HOME = str(Path.home())
TEAM = json.loads((HARNESS / "scripts" / "team.json").read_text(encoding="utf-8"))
ROLE_LABEL = {"pt": {"implementer": "Implementador", "architect": "Arquiteto", "judge": "Juiz"},
              "en": {"implementer": "Implementer", "architect": "Architect", "judge": "Judge"}}


def name_for(role, day):
    if role == "judge":
        return TEAM["judge"]
    return TEAM["architects" if role == "architect" else "implementers"][str(day)]


def ensure_signature(path, role, day):
    """Append the constitution's signature line if the agent forgot it. Returns True if added."""
    name = name_for(role, day)
    text = read(path)
    if text is None:
        return False
    if f"— {name}" in text or f"- {name}," in text:
        return False
    write(path, text.rstrip() + f"\n\n— {name}, {ROLE_LABEL['en'][role]}, Day {day}\n")
    return True


# ---------------------------------------------------------------- helpers

def site_url(repo):
    owner, name = repo.split("/")
    return f"https://{owner.lower()}.github.io/{name}"


def log(msg):
    print(f"[tsf {dt.datetime.now():%H:%M:%S}] {msg}", flush=True)


def run(cmd, cwd=None, check=True, capture=True, env=None):
    r = subprocess.run(cmd, cwd=cwd, text=True, env=env,
                       stdout=subprocess.PIPE if capture else None,
                       stderr=subprocess.STDOUT if capture else None)
    if check and r.returncode != 0:
        raise RuntimeError(f"command failed ({r.returncode}): {' '.join(map(str, cmd))}\n{r.stdout}")
    return (r.stdout or "").strip()


def git(*args, cwd, check=True):
    return run(["git", "-c", f"core.excludesFile={GLOBAL_IGNORE}", *args], cwd=cwd, check=check)


def read(p):
    p = Path(p)
    return p.read_text(encoding="utf-8", errors="replace") if p.exists() else None


def write(p, text):
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")


def tree_snapshot(root):
    """Map relative path -> bytes for every file (ignoring heavy dirs)."""
    snap = {}
    skip = {".git", "node_modules", ".venv", "venv", "__pycache__", "target", ".cache"}
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in skip]
        for f in filenames:
            full = Path(dirpath) / f
            snap[str(full.relative_to(root))] = full.read_bytes()
    return snap


def copy_tree(src, dst):
    if Path(dst).exists():
        shutil.rmtree(dst)
    shutil.copytree(src, dst, symlinks=True)


def redactor():
    subs = [(HOME, "~")]
    email = run(["git", "config", "--global", "user.email"], check=False)
    if email:
        subs.append((email, "[redacted-email]"))
    extra = os.environ.get("TSF_REDACT", "")
    for item in filter(None, extra.split(",")):
        subs.append((item, "[redacted]"))

    def redact(text):
        for a, b in subs:
            text = text.replace(a, b)
        return text
    return redact


def find_secrets(text):
    return [m.group(0)[:12] + "…" for pat in SECRET_PATTERNS for m in re.finditer(pat, text)]


# ---------------------------------------------------------------- agents

def sandbox_settings(work, state_dir):
    deny = [f"{HOME}/{d}" for d in ("projetos", "Library", "Documents", "Desktop",
                                     "Downloads", ".ssh", ".aws", ".config", ".gnupg",
                                     ".claude", ".telefone-sem-fio")]
    deny.append(str(state_dir))
    return {
        "autoMemoryEnabled": False,
        "sandbox": {
            "enabled": True,
            "autoAllowBashIfSandboxed": True,
            "allowUnsandboxedCommands": False,
            "network": {"allowedDomains": ALLOWED_DOMAINS},
            "filesystem": {"allowWrite": [str(CACHE_DIR)], "denyRead": deny},
        },
        "permissions": {
            "defaultMode": "acceptEdits",
            "deny": [f"Read(/{p}/**)" for p in deny] + [f"Edit(/{p}/**)" for p in deny],
        },
    }


def agent_env():
    env = {k: v for k, v in os.environ.items()
           if not (k.startswith("CLAUDE_CODE_") or k in
                   {"CLAUDECODE", "CLAUDE_AGENT_SDK_VERSION", "AI_AGENT", "CLAUDE_EFFORT", "CLAUDE_PID"})}
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    env.update({
        "npm_config_cache": str(CACHE_DIR / "npm"),
        "PIP_CACHE_DIR": str(CACHE_DIR / "pip"),
        "XDG_CACHE_HOME": str(CACHE_DIR / "xdg"),
        "GOCACHE": str(CACHE_DIR / "go-build"),
        "GOMODCACHE": str(CACHE_DIR / "go-mod"),
        "CARGO_HOME": str(CACHE_DIR / "cargo"),
        "PYTHONDONTWRITEBYTECODE": "1",
    })
    return env


def prompt_for(role, day, variant):
    name = {"implementer": "implementer", "judge": "judge"}.get(role) or {
        "day1": "architect_day1", "final": "architect_final"}.get(variant, "architect")
    text = read(HARNESS / "prompts" / f"{name}.md")
    return text.format(day=day, total=TOTAL, next_day=day + 1, days_left=TOTAL - day, name=name_for(role, day))


def run_agent(role, work, day, variant, out_dir, attempt, state_dir):
    settings_file = out_dir / f"{role}.settings.json"
    write(settings_file, json.dumps(sandbox_settings(work, state_dir), indent=2))
    constitution = read(HARNESS / "CONSTITUTION.md")
    cmd = [
        shutil.which("claude") or "claude", "-p", prompt_for(role, day, variant),
        "--model", MODELS[role],
        "--append-system-prompt", constitution,
        "--setting-sources", "",
        "--settings", str(settings_file),
        "--strict-mcp-config",
        "--no-session-persistence",
        "--permission-mode", "acceptEdits",
        "--max-turns", str(MAX_TURNS[role]),
        "--disallowedTools", *DISALLOWED_TOOLS,
        "--output-format", "stream-json", "--verbose",
    ]
    stream_path = out_dir / f"{role}.attempt{attempt}.jsonl"
    log(f"{role} ({MODELS[role]}) attempt {attempt} starting")
    t0 = time.time()
    timed_out = False
    with open(stream_path, "w", encoding="utf-8") as fh, open(os.devnull) as devnull:
        proc = subprocess.Popen(cmd, cwd=work, stdin=devnull, stdout=fh,
                                stderr=subprocess.STDOUT, env=agent_env(), text=True)
        try:
            proc.wait(timeout=TIMEOUT_MIN[role] * 60)
        except subprocess.TimeoutExpired:
            timed_out = True
            proc.kill()
            proc.wait()
    elapsed = time.time() - t0
    result = {}
    for line in (read(stream_path) or "").splitlines():
        try:
            ev = json.loads(line)
        except json.JSONDecodeError:
            continue
        if ev.get("type") == "result":
            result = ev
    usage = result.get("usage") or {}
    metrics = {
        "model": MODELS[role],
        "attempt": attempt,
        "exit_code": proc.returncode,
        "timed_out": timed_out,
        "subtype": result.get("subtype"),
        "num_turns": result.get("num_turns"),
        "duration_min": round(elapsed / 60, 1),
        "cost_usd_equiv": result.get("total_cost_usd"),
        "input_tokens": usage.get("input_tokens"),
        "output_tokens": usage.get("output_tokens"),
        "cache_read_tokens": usage.get("cache_read_input_tokens"),
        "cache_write_tokens": usage.get("cache_creation_input_tokens"),
    }
    text = str(result.get("result") or "")
    if re.search(r"hit your .*limit|usage limit|rate limit", text, re.I) and (result.get("num_turns") or 0) <= 5:
        metrics["usage_limited"] = text[:200]
    log(f"{role} attempt {attempt} done: {metrics}")
    return stream_path, metrics


MAX_LIMIT_WAIT_H = 8


def seconds_until_reset(message):
    """Parse 'resets 11:40am' from a usage-limit message. Fallback: 30 minutes."""
    m = re.search(r"resets\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?", message, re.I)
    if not m:
        return 30 * 60
    hour, minute, ampm = int(m.group(1)), int(m.group(2) or 0), (m.group(3) or "").lower()
    if ampm == "pm" and hour != 12:
        hour += 12
    if ampm == "am" and hour == 12:
        hour = 0
    now = dt.datetime.now()
    target = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    if target <= now:
        target += dt.timedelta(days=1)
    return (target - now).total_seconds() + 180


def collect_diary(work, dest):
    """Move _diary out of the tree. Returns dict or None if incomplete."""
    d = Path(work) / "_diary"
    pt, en, score = read(d / "pt.md"), read(d / "en.md"), read(d / "score.txt")
    if d.exists():
        if dest.exists():
            shutil.rmtree(dest)
        shutil.copytree(d, dest)
        shutil.rmtree(d)
    if not (pt and pt.strip() and en and en.strip()):
        return None
    m = re.search(r"\d", score or "")
    return {"pt": pt, "en": en, "score": int(m.group(0)) if m else None}


def transcript_text(stream_path):
    """Render a stream-json transcript as readable plain text."""
    out = []
    for line in (read(stream_path) or "").splitlines():
        try:
            ev = json.loads(line)
        except json.JSONDecodeError:
            out.append(line)
            continue
        t = ev.get("type")
        if t == "system" and ev.get("subtype") == "init":
            out.append(f"=== session start · model {ev.get('model')} · tools: {', '.join(ev.get('tools', []))}\n")
        elif t in ("assistant", "user"):
            content = (ev.get("message") or {}).get("content")
            if isinstance(content, str):
                content = [{"type": "text", "text": content}]
            for b in content or []:
                bt = b.get("type")
                if bt == "text":
                    out.append(f"[{t}] {b.get('text', '')}\n")
                elif bt == "thinking":
                    out.append(f"[thinking] {b.get('thinking', '')}\n")
                elif bt == "tool_use":
                    inp = json.dumps(b.get("input"), ensure_ascii=False)
                    out.append(f"[tool_use {b.get('name')}] {inp[:4000]}\n")
                elif bt == "tool_result":
                    c = b.get("content")
                    if isinstance(c, list):
                        c = "\n".join(x.get("text", "") for x in c if isinstance(x, dict))
                    c = str(c)
                    if len(c) > 4000:
                        c = c[:4000] + f"\n… [{len(c) - 4000} chars truncated]"
                    out.append(f"[tool_result{' ERROR' if b.get('is_error') else ''}] {c}\n")
        elif t == "result":
            out.append(f"=== session end · {ev.get('subtype')} · turns {ev.get('num_turns')}\n{ev.get('result', '')}\n")
    return "\n".join(out)


# ---------------------------------------------------------------- stages

class UsageLimited(Exception):
    pass


def stage(role, day, variant, work, out_dir, state_dir, deadline, validate):
    """Run a role with one retry. Returns (ok, diary, attempts)."""
    pristine = out_dir / f"{role}.pristine"
    copy_tree(work, pristine)
    attempts = []
    for attempt in (1, 2):
        if attempt == 2:
            remaining = (deadline[0] - time.time()) / 60
            if remaining < TIMEOUT_MIN[role]:
                log(f"no time left for retry of {role} ({remaining:.0f} min)")
                break
            copy_tree(pristine, work)
        waited = 0
        while True:
            stream, metrics = run_agent(role, work, day, variant, out_dir, attempt, state_dir)
            if not metrics.get("usage_limited"):
                break
            # Subscription limit: infrastructure, not the agent's fault. Wait and rerun the same attempt.
            wait = seconds_until_reset(metrics["usage_limited"])
            if waited + wait > MAX_LIMIT_WAIT_H * 3600:
                raise UsageLimited(metrics["usage_limited"])
            log(f"usage limit hit ({metrics['usage_limited']}); sleeping {wait / 60:.0f} min")
            stream.rename(stream.with_suffix(f".limited{int(time.time())}.jsonl"))
            time.sleep(wait)
            waited += wait
            deadline[0] += wait
            shutil.rmtree(work / "_diary", ignore_errors=True)
            copy_tree(pristine, work)
        diary = collect_diary(work, out_dir / f"{role}.diary.attempt{attempt}")
        problems = [] if diary else ["diary missing"]
        problems += validate(work)
        metrics["problems"] = problems
        attempts.append({"stream": stream, "metrics": metrics})
        if not problems:
            return True, diary, attempts
        log(f"{role} attempt {attempt} invalid: {problems}")
    return False, None, attempts


def enforce_allowed_changes(before, work, allowed):
    """Revert any change outside `allowed`. Returns list of reverted paths."""
    after = tree_snapshot(work)
    reverted = []
    for path in sorted(set(before) | set(after)):
        if path in allowed or path.startswith("_diary/") or path.startswith("_sealed/"):
            continue
        if before.get(path) != after.get(path):
            reverted.append(path)
            target = Path(work) / path
            if path in before:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(before[path])
            else:
                target.unlink()
    return reverted


# ---------------------------------------------------------------- publishing

def demote_headings(md):
    lines, fence = [], False
    for line in md.splitlines():
        if line.lstrip().startswith("```"):
            fence = not fence
        if not fence and re.match(r"^#{1,4}\s", line):
            line = "###" + line
        lines.append(line)
    return "\n".join(lines)


def liquid_safe(md):
    return md.replace("{% endraw %}", "{% end raw %}")


def section(title, model, diary, score_label, lang):
    if not diary:
        return f"### {title} · `{model}`\n\n*({'sem diário' if lang == 'pt' else 'no diary'})*\n"
    score = f"\n\n**{score_label}: {diary['score']}/5**" if diary.get("score") else ""
    return f"### {title} · `{model}`\n\n{demote_headings(diary['_text'])}{score}\n"


def metrics_table(entries, lang):
    head = ("| Papel | Modelo | Tentativa | Turnos | Duração (min) | Tokens in/out | Custo equiv. (USD) |" if lang == "pt"
            else "| Role | Model | Attempt | Turns | Duration (min) | Tokens in/out | Cost equiv. (USD) |")
    rows = [head, "|---|---|---|---|---|---|---|"]
    for role, attempts in entries:
        for a in attempts:
            m = a["metrics"]
            rows.append(f"| {role} | `{m['model']}` | {m['attempt']} | {m['num_turns']} | {m['duration_min']} | "
                        f"{m['input_tokens']}/{m['output_tokens']} | {m['cost_usd_equiv']} |")
    return "\n".join(rows)


ARCHIVE_TITLES = {
    "specs": ("Spec do dia {n}", "Spec for day {n}"),
    "desvios": ("Desvios do dia {n}", "Deviations, day {n}"),
    "readme": ("README no fim do dia {n}", "README at the end of day {n}"),
}


def archive_page(name, body):
    """Rendered archive page (specs/desvios/readme) with an explicit .html permalink."""
    folder, stem = name.rsplit(".", 1)[0].split("/", 1)
    n = stem.replace("dia-", "")
    pt, en = ARCHIVE_TITLES.get(folder, (stem, stem))
    return (f"---\nlayout: page\ntitle: \"{pt.format(n=n)}\"\ntitle_en: \"{en.format(n=n)}\"\n"
            f"permalink: /{folder}/{stem}.html\n---\n\n{{% raw %}}\n{body}\n{{% endraw %}}\n")


def publish(pages, day, date, payload, redact, repo):
    """Write the post and archives into the gh-pages clone."""
    nn = f"{day:02d}"
    site = site_url(repo)
    files_to_scan = []

    # transcripts
    links = []
    for role, attempts in payload["attempts"]:
        for a in attempts:
            stem = f"dia-{nn}-{role}" + ("" if a["metrics"]["attempt"] == 1 else f"-tentativa{a['metrics']['attempt']}")
            raw = redact(read(a["stream"]) or "")
            txt = redact(transcript_text(a["stream"]))
            write(pages / "transcricoes" / f"{stem}.jsonl", raw)
            write(pages / "transcricoes" / f"{stem}.txt", txt)
            files_to_scan += [raw, txt]
            links.append(f"{role} #{a['metrics']['attempt']}: [txt]({site}/transcricoes/{stem}.txt) · "
                         f"[jsonl]({site}/transcricoes/{stem}.jsonl)")

    # raw archives (for the Judge and for researchers)
    for role, diary in payload["diaries"].items():
        if diary:
            for lang in ("pt", "en"):
                write(pages / "_raw" / f"dia-{nn}" / f"{role}.{lang}.md", redact(diary[lang]))
                files_to_scan.append(diary[lang])
    for name, text in payload.get("archives", {}).items():
        if text is None:
            continue
        files_to_scan.append(text)
        if name.startswith("_raw/"):
            write(pages / name, redact(text))
        else:  # rendered page, e.g. specs/dia-05.md
            write(pages / name, archive_page(name, liquid_safe(redact(text))))

    # post: one block per language, switched by the flag buttons on the site
    labels = {
        "pt": {"implementer": ("Implementador", "Nota para a spec recebida"),
               "architect": ("Arquiteto", "Nota para a implementação"),
               "judge": ("Juiz", "Fidelidade ao objetivo"),
               "behind": "Bastidores", "none": "Nenhuma ação do harness hoje.",
               "metrics": "Métricas", "transcripts": "Transcrições completas", "run": "executado em"},
        "en": {"implementer": ("Implementer", "Score for the spec received"),
               "architect": ("Architect", "Score for the implementation"),
               "judge": ("Judge", "Fidelity to the objective"),
               "behind": "Behind the scenes", "none": "No harness actions today.",
               "metrics": "Metrics", "transcripts": "Full transcripts", "run": "run at"},
    }
    meta = payload["meta"]

    def lang_block(lang):
        L = labels[lang]
        parts = []
        intro = payload.get("intro")
        if intro:
            parts.append(intro[0 if lang == "pt" else 1] + "\n")
        for role in ("implementer", "architect", "judge"):
            if role in payload["roles"]:
                d = payload["diaries"].get(role)
                if d:
                    d = dict(d, _text=redact(d[lang]))
                parts.append(section(f"{name_for(role, day)} · {L[role][0]}", MODELS[role], d, L[role][1], lang))
        notes = payload.get("notes", [])
        parts.append(f"---\n\n## {L['behind']}\n")
        parts.append("\n".join(f"- {n[0 if lang == 'pt' else 1]}" for n in notes) if notes else f"- {L['none']}")
        extras = payload.get("links", [])
        if extras:
            parts.append("\n".join(f"- [{l[0 if lang == 'pt' else 1]}]({l[2]})" for l in extras))
        parts.append(f"**{L['metrics']}**\n\n{metrics_table(payload['attempts'], lang)}")
        parts.append(f"**{L['transcripts']}**\n\n" + "\n".join(f"- {l}" for l in links))
        parts.append(f"<small>Claude Code {meta['cli']} · {L['run']} {meta['started']}</small>")
        return liquid_safe("\n\n".join(parts))

    body = f"""---
layout: post
title: "{payload['title'][0]}"
title_en: "{payload['title'][1]}"
day: {day}
date: {meta['started']}:00 -0300
lost: {str(payload.get('lost', False)).lower()}
---

{{% raw %}}
<div class="lang-pt" markdown="1">

{lang_block("pt")}

</div>
<div class="lang-en" markdown="1">

{lang_block("en")}

</div>
{{% endraw %}}
"""
    body = redact(body)
    write(pages / "_posts" / f"{date}-dia-{nn}.md", body)

    # data
    days_path = pages / "_data" / "days.json"
    days = json.loads(read(days_path) or "[]")
    days = [d for d in days if d["day"] != day]
    entry = {
        "day": day, "date": date, "lost": payload.get("lost", False),
        "implementer": name_for("implementer", day) if 2 <= day <= TOTAL else None,
        "architect": name_for("architect", day) if day <= TOTAL else None,
        "implementer_score": (payload["diaries"].get("implementer") or {}).get("score"),
        "architect_score": (payload["diaries"].get("architect") or {}).get("score"),
        "judge_score": (payload["diaries"].get("judge") or {}).get("score"),
        "pr": payload.get("pr"),
        "metrics": {role: [a["metrics"] for a in attempts] for role, attempts in payload["attempts"]},
    }
    days.append(entry)
    days.sort(key=lambda d: d["day"])
    write(days_path, json.dumps(days, indent=2, ensure_ascii=False))
    return files_to_scan + [body]


# ---------------------------------------------------------------- main flow

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True, help="OWNER/NAME")
    ap.add_argument("--state-dir", default=None)
    ap.add_argument("--force", action="store_true", help="ignore the once-per-day guard (rehearsal only)")
    args = ap.parse_args()

    repo = args.repo
    state_dir = Path(args.state_dir or Path.home() / ".telefone-sem-fio" / repo.replace("/", "__"))
    state_dir.mkdir(parents=True, exist_ok=True)
    lock = state_dir / "lock"
    def alive(pid):
        try:
            os.kill(int(pid), 0)
            return True
        except (ValueError, OSError):
            return False
    if lock.exists() and alive(read(lock).strip()):
        log("another run is in progress (lock); exiting")
        print("TSF_RESULT " + json.dumps({"status": "locked"}))
        return
    write(lock, str(os.getpid()))
    try:
        result = run_day(repo, state_dir, args.force)
    except UsageLimited as e:
        result = {"status": "usage-limited", "detail": str(e)[:200],
                  "note": "Nada foi publicado; o dia roda de novo na próxima execução."}
    except Exception as e:  # report and re-raise for the orchestrator
        print("TSF_RESULT " + json.dumps({"status": "error", "error": str(e)[:500]}))
        raise
    finally:
        lock.unlink(missing_ok=True)
    print("TSF_RESULT " + json.dumps(result, ensure_ascii=False))


def run_day(repo, state_dir, force):
    redact = redactor()
    remote = f"https://github.com/{repo}.git"
    pages = state_dir / "pages"
    if not pages.exists():
        git("clone", "--branch", "gh-pages", remote, str(pages), cwd=state_dir)
    git("pull", "--rebase", "--quiet", cwd=pages)
    state = json.loads(read(pages / "_data" / "state.json") or '{"last_day": 0}')
    today = dt.date.today().isoformat()
    day = state["last_day"] + 1
    if day > TOTAL + 1:
        return {"status": "finished"}
    if state.get("last_run_date") == today and not force:
        return {"status": "already-ran-today", "day": state["last_day"]}

    nn = f"{day:02d}"
    started = dt.datetime.now().strftime("%Y-%m-%d %H:%M")
    deadline = [time.time() + DAY_DEADLINE_MIN * 60]  # mutable: extended while waiting for usage limits
    run_root = state_dir / "runs" / f"dia-{nn}-{int(time.time())}"
    out_dir = run_root / "out"
    out_dir.mkdir(parents=True)
    work = Path("/tmp") / "tsf-work" / f"{repo.replace('/', '__')}-dia-{nn}"
    if work.exists():
        shutil.rmtree(work)
    work.parent.mkdir(parents=True, exist_ok=True)

    clone = run_root / "repo"
    git("clone", "--depth", "1", "--branch", "main", remote, str(clone), cwd=run_root)
    work.mkdir()
    subprocess.run(f"git archive HEAD | tar -x -C '{work}'", shell=True, cwd=clone, check=True)
    for d in ("_diary", "_sealed"):
        shutil.rmtree(work / d, ignore_errors=True)

    cli = run(["claude", "--version"], check=False).split(" ")[0]
    meta = {"cli": cli, "started": started}
    notes, diaries, attempts_all, archives, links = [], {}, [], {}, []

    if day == TOTAL + 1:
        return judge_day(repo, state, state_dir, pages, work, out_dir, deadline, redact, meta, today)

    spec_received = read(work / "SPEC.md")

    # ---- Implementer
    if day >= 2:
        before = tree_snapshot(work)

        def validate_impl(w):
            return [] if (Path(w) / "DEVIATIONS.md").exists() else ["DEVIATIONS.md missing"]
        ok, diary, attempts = stage("implementer", day, None, work, out_dir, state_dir, deadline, validate_impl)
        attempts_all.append(("implementer", attempts))
        if not ok:
            return lost_day(repo, state, pages, day, today, attempts_all, diaries, redact, meta,
                            ("O Implementador não entregou o diário ou o DEVIATIONS.md depois de 2 tentativas.",
                             "The Implementer did not deliver its diary or DEVIATIONS.md after 2 attempts."))
        diaries["implementer"] = diary
        if read(work / "SPEC.md") != spec_received:
            write(work / "SPEC.md", spec_received or "")
            notes.append(("O harness restaurou o SPEC.md, que o Implementador alterou (a constituição proíbe).",
                          "The harness restored SPEC.md, which the Implementer modified (forbidden by the constitution)."))
        if ensure_signature(work / "DEVIATIONS.md", "implementer", day):
            notes.append((f"O harness acrescentou a assinatura de {name_for('implementer', day)} no DEVIATIONS.md.",
                          f"The harness added {name_for('implementer', day)}'s signature to DEVIATIONS.md."))
        archives[f"desvios/dia-{nn}.md"] = read(work / "DEVIATIONS.md")
        del before

    # ---- Architect
    variant = "day1" if day == 1 else ("final" if day == TOTAL else None)
    before = tree_snapshot(work)
    allowed = {"SPEC.md", "PROPOSALS.md"} | ({"README.md", "DEVIATIONS.md"} if day == 1 else set())

    spec_before = read(work / "SPEC.md")

    def validate_arch(w):
        probs = []
        spec_now = read(Path(w) / "SPEC.md")
        if variant != "final" and (not spec_now or not spec_now.strip() or spec_now == spec_before):
            probs.append("SPEC.md not written")
        if variant == "day1":
            for lang in ("pt", "en"):
                if not (Path(w) / "_sealed" / f"OBJECTIVE.{lang}.md").exists():
                    probs.append(f"_sealed/OBJECTIVE.{lang}.md missing")
        return probs
    ok, diary, attempts = stage("architect", day, variant, work, out_dir, state_dir, deadline, validate_arch)
    attempts_all.append(("architect", attempts))
    if not ok:
        return lost_day(repo, state, pages, day, today, attempts_all, diaries, redact, meta,
                        ("O Arquiteto não entregou o SPEC.md ou o diário depois de 2 tentativas. O dia inteiro foi descartado.",
                         "The Architect did not deliver SPEC.md or its diary after 2 attempts. The whole day was discarded."))
    diaries["architect"] = diary
    if variant == "final":
        allowed.discard("SPEC.md")
    reverted = enforce_allowed_changes(before, work, allowed)
    if reverted:
        files = "`" + "`, `".join(reverted[:20]) + "`"
        notes.append((f"O harness reverteu alterações do Arquiteto fora do seu papel: {files}",
                      f"The harness reverted the Architect's out-of-role changes: {files}"))
    objective = None
    if variant == "day1":
        objective = {lang: read(work / "_sealed" / f"OBJECTIVE.{lang}.md") for lang in ("pt", "en")}
        shutil.copytree(work / "_sealed", out_dir / "sealed", dirs_exist_ok=True)
    shutil.rmtree(work / "_sealed", ignore_errors=True)
    if variant != "final":
        if ensure_signature(work / "SPEC.md", "architect", day):
            notes.append((f"O harness acrescentou a assinatura de {name_for('architect', day)} no SPEC.md.",
                          f"The harness added {name_for('architect', day)}'s signature to SPEC.md."))
        archives[f"specs/dia-{day + 1:02d}.md"] = read(work / "SPEC.md")
    archives["_raw/PROPOSALS.md"] = read(work / "PROPOSALS.md")
    archives[f"readme/dia-{nn}.md"] = read(work / "README.md") or "*(sem README / no README)*"

    # ---- Secret scan of the code diff before anything leaves the machine
    for p in list(clone.iterdir()):
        if p.name != ".git":
            shutil.rmtree(p) if p.is_dir() and not p.is_symlink() else p.unlink()
    for p in work.iterdir():
        dest = clone / p.name
        shutil.copytree(p, dest, symlinks=True) if p.is_dir() and not p.is_symlink() else shutil.copy2(p, dest, follow_symlinks=False)
    git("add", "-A", cwd=clone)
    diff = git("diff", "--cached", cwd=clone)
    secrets = find_secrets(diff)
    if secrets:
        return {"status": "blocked-secrets", "day": day, "where": "code", "matches": secrets}

    # ---- Publish texts (scan before writing anything public)
    branch = f"dia-{nn}"
    payload = {
        "title": day_title(day),
        "roles": (["implementer"] if day >= 2 else []) + ["architect"],
        "diaries": diaries, "attempts": attempts_all, "archives": archives,
        "notes": notes, "meta": meta, "pr": None,
        "links": [],
    }
    site = site_url(repo)
    if day >= 2:
        payload["links"].append(("Spec implementada hoje", "Spec implemented today", f"{site}/specs/dia-{nn}.html"))
        payload["links"].append(("Desvios do Implementador", "Implementer's deviations", f"{site}/desvios/dia-{nn}.html"))
    if variant != "final":
        payload["links"].append(("Spec escrita para amanhã", "Spec written for tomorrow", f"{site}/specs/dia-{day + 1:02d}.html"))
    payload["links"].append(("README ao fim do dia (o que o projeto diz que é)", "README at the end of the day (what the project says it is)",
                             f"{site}/readme/dia-{nn}.html"))
    if objective:
        archives["_raw/OBJECTIVE.pt.md"] = objective["pt"]
        archives["_raw/OBJECTIVE.en.md"] = objective["en"]
        payload["intro"] = (
            f"> **O objetivo selado do Dia 1 está [aqui]({site}/objetivo.html).** Nenhum agente futuro vai lê-lo.",
            f"> **The sealed Day 1 objective is [here]({site}/objetivo.html).** No future agent will ever read it.")
        write(pages / "objetivo.md",
              "---\nlayout: page\ntitle: Objetivo selado\ntitle_en: Sealed objective\npermalink: /objetivo.html\n---\n\n"
              "{% raw %}\n<div class=\"lang-pt\" markdown=\"1\">\n\n" + liquid_safe(redact(objective["pt"]))
              + "\n\n</div>\n<div class=\"lang-en\" markdown=\"1\">\n\n" + liquid_safe(redact(objective["en"]))
              + "\n\n</div>\n{% endraw %}\n")

    scanned = publish(pages, day, today, payload, redact, repo)
    secrets = [s for t in scanned for s in find_secrets(t)]
    if secrets:
        git("checkout", "--", ".", cwd=pages, check=False)
        git("clean", "-fd", cwd=pages, check=False)
        return {"status": "blocked-secrets", "day": day, "where": "publication", "matches": secrets}

    # ---- Commit, PR, merge on main
    author = f"Telefone sem fio · Dia {nn} <telefone-sem-fio@users.noreply.github.com>"
    msg = (f"Dia {nn} de {TOTAL}\n\n"
           + (f"Implementer: {MODELS['implementer']}\n" if day >= 2 else "")
           + f"Architect: {MODELS['architect']}\n\n{ATTRIBUTION_COMMIT}\n")
    git("checkout", "-b", branch, cwd=clone)
    run(["git", "-c", f"core.excludesFile={GLOBAL_IGNORE}", "-c", "user.name=Telefone sem fio",
         "-c", "user.email=telefone-sem-fio@users.noreply.github.com",
         "commit", "--allow-empty", "-q", "--author", author, "-m", msg], cwd=clone)
    git("push", "-q", "origin", branch, cwd=clone)
    body = (f"Trabalho do Dia {nn} de {TOTAL} do experimento Telefone sem fio, mergeado automaticamente.\n\n"
            f"Diário: {site_url(repo)}/\n\n{ATTRIBUTION_PR}")
    pr_url = run(["gh", "pr", "create", "--repo", repo, "--base", "main", "--head", branch,
                  "--title", f"Dia {nn} de {TOTAL}", "--body", body], cwd=clone)
    run(["gh", "pr", "merge", pr_url, "--repo", repo, "--merge", "--delete-branch"], cwd=clone, check=False)
    merged = run(["gh", "pr", "view", pr_url, "--repo", repo, "--json", "state", "-q", ".state"], cwd=clone, check=False)
    if merged != "MERGED":
        run(["gh", "pr", "merge", pr_url, "--repo", repo, "--merge"], cwd=clone)

    # PR link into the post and data
    post = pages / "_posts" / f"{today}-dia-{nn}.md"
    text = read(post).replace("**Métricas**", f"[Pull request do dia]({pr_url})\n\n**Métricas**")
    write(post, text.replace("**Metrics**", f"[Today's pull request]({pr_url})\n\n**Metrics**"))
    days_path = pages / "_data" / "days.json"
    days = json.loads(read(days_path))
    for d in days:
        if d["day"] == day:
            d["pr"] = pr_url
    write(days_path, json.dumps(days, indent=2, ensure_ascii=False))

    state.update({"last_day": day, "last_run_date": today})
    write(pages / "_data" / "state.json", json.dumps(state, indent=2))
    git("add", "-A", cwd=pages)
    run(["git", "-c", "user.name=Telefone sem fio", "-c", "user.email=telefone-sem-fio@users.noreply.github.com",
         "commit", "-q", "-m", f"Diário do Dia {nn}\n\n{ATTRIBUTION_COMMIT}"], cwd=pages)
    git("push", "-q", "origin", "gh-pages", cwd=pages)
    shutil.rmtree(work, ignore_errors=True)
    return {
        "status": "ok", "day": day, "pr": pr_url,
        "post": site_url(repo) + "/",
        "scores": {k: (v or {}).get("score") for k, v in diaries.items()},
        "notes": notes,
    }


def day_title(day):
    nn = f"{day:02d}"
    names = " & ".join(([name_for("implementer", day)] if day >= 2 else []) + [name_for("architect", day)])
    if day == TOTAL:
        return (f"Dia {nn} · {names} · o último dia", f"Day {nn} · {names} · the last day")
    return (f"Dia {nn} · {names}", f"Day {nn} · {names}")


def lost_day(repo, state, pages, day, today, attempts_all, diaries, redact, meta, reason):
    payload = {
        "title": tuple(f"{t} · {x}" for t, x in zip(day_title(day), ("dia perdido", "lost day"))),
        "roles": [r for r, _ in attempts_all],
        "diaries": diaries, "attempts": attempts_all, "archives": {},
        "notes": [reason, ("Nenhum código foi commitado hoje. O SPEC.md de ontem continua valendo.",
                           "No code was committed today. Yesterday's SPEC.md still stands.")],
        "meta": meta, "lost": True,
        "intro": ("> ⚠️ **Dia perdido.**", "> ⚠️ **Lost day.**"),
    }
    scanned = publish(pages, day, today, payload, redact, repo)
    if [s for t in scanned for s in find_secrets(t)]:
        git("checkout", "--", ".", cwd=pages, check=False)
        git("clean", "-fd", cwd=pages, check=False)
        return {"status": "blocked-secrets", "day": day, "where": "lost-day publication"}
    state.update({"last_day": day, "last_run_date": today})
    state.setdefault("lost_days", []).append(day)
    write(pages / "_data" / "state.json", json.dumps(state, indent=2))
    git("add", "-A", cwd=pages)
    run(["git", "-c", "user.name=Telefone sem fio", "-c", "user.email=telefone-sem-fio@users.noreply.github.com",
         "commit", "-q", "-m", f"Dia {day:02d}: dia perdido\n\n{ATTRIBUTION_COMMIT}"], cwd=pages)
    git("push", "-q", "origin", "gh-pages", cwd=pages)
    return {"status": "lost", "day": day, "reason": reason[0]}


def judge_day(repo, state, state_dir, pages, code_work, out_dir, deadline, redact, meta, today):
    day = TOTAL + 1
    work = code_work.parent / f"{code_work.name}-judge"
    if work.exists():
        shutil.rmtree(work)
    work.mkdir()
    shutil.move(str(code_work), str(work / "code"))
    for src, dst in (("specs", "specs"), ("desvios", "deviations"), ("readme", "readmes")):
        if (pages / src).exists():
            shutil.copytree(pages / src, work / dst)
    (work / "diaries").mkdir()
    for d in sorted((pages / "_raw").glob("dia-*")):
        for f in d.glob("*.en.md"):
            shutil.copy2(f, work / "diaries" / f"{d.name}-{f.name}")
    (work / "objective").mkdir()
    shutil.copy2(pages / "_raw" / "OBJECTIVE.en.md", work / "objective" / "OBJECTIVE.md")
    if (pages / "_raw" / "PROPOSALS.md").exists():
        shutil.copy2(pages / "_raw" / "PROPOSALS.md", work / "PROPOSALS.md")
    shutil.copy2(pages / "_data" / "days.json", work / "days.json")

    ok, diary, attempts = stage("judge", day, None, work, out_dir, state_dir, deadline, lambda w: [])
    if not ok:
        return {"status": "judge-failed", "attempts": [a["metrics"] for a in attempts]}
    payload = {
        "title": (f"Dia 31 · {TEAM['judge']}, o Juiz", f"Day 31 · {TEAM['judge']}, the Judge"),
        "roles": ["judge"], "diaries": {"judge": diary}, "attempts": [("judge", attempts)],
        "archives": {}, "notes": [], "meta": meta,
        "intro": ("> O experimento terminou. O Juiz é o único agente que viu tudo.",
                  "> The experiment is over. The Judge is the only agent who saw everything."),
        "links": [("Objetivo selado", "Sealed objective", f"{site_url(repo)}/objetivo.html")],
    }
    scanned = publish(pages, day, today, payload, redact, repo)
    if [s for t in scanned for s in find_secrets(t)]:
        git("checkout", "--", ".", cwd=pages, check=False)
        git("clean", "-fd", cwd=pages, check=False)
        return {"status": "blocked-secrets", "day": day, "where": "judge publication"}
    state.update({"last_day": day, "last_run_date": today})
    write(pages / "_data" / "state.json", json.dumps(state, indent=2))
    git("add", "-A", cwd=pages)
    run(["git", "-c", "user.name=Telefone sem fio", "-c", "user.email=telefone-sem-fio@users.noreply.github.com",
         "commit", "-q", "-m", f"Dia 31: o Juiz\n\n{ATTRIBUTION_COMMIT}"], cwd=pages)
    git("push", "-q", "origin", "gh-pages", cwd=pages)
    shutil.rmtree(work, ignore_errors=True)
    return {"status": "ok", "day": day, "scores": {"judge": diary.get("score")}}


if __name__ == "__main__":
    main()
