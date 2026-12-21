#!/usr/bin/env python3
"""Automated live HTTPS validation for Lintara Phase 1.5B.2 fixtures.

Validates against https://lintara.azf.my.id using Python stdlib only:
- /health.txt (expects LINTARA_OK)
- All 6 HTTP size probes (/probes/probe_*.txt)
- All 30 package manifests (/manifests/*.json)
- All expected payload chunks (/payloads/<id>/NNNN.txt)
- Byte-for-byte equality & CRC32 against local raw/test_<size>.bin
- All 6 negative fixtures (/fixtures/neg/*)

Uses bounded concurrency (6 workers), explicit timeouts, detects unexpected
HTML fallbacks, and writes docs/REMOTE_FIXTURE_VALIDATION.md.
"""
import base64
import concurrent.futures
import json
import os
import ssl
import sys
import time
import urllib.error
import urllib.request
import zlib

BASE_URL = "https://lintara.azf.my.id"
TIMEOUT_SEC = 15
MAX_WORKERS = 6

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
PAYLOADS_DIR = os.path.join(PUBLIC, "payloads")
MANIFESTS_DIR = os.path.join(PUBLIC, "manifests")
PROBES_DIR = os.path.join(PUBLIC, "probes")
NEG_DIR = os.path.join(PUBLIC, "fixtures", "neg")
RAW_DIR = os.path.join(ROOT, "raw")
REPO_ROOT = os.path.dirname(os.path.dirname(ROOT))
REPORT_PATH = os.path.join(REPO_ROOT, "docs", "REMOTE_FIXTURE_VALIDATION.md")

SSL_CTX = ssl.create_default_context()


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


OPENER = urllib.request.build_opener(
    urllib.request.HTTPSHandler(context=SSL_CTX),
    NoRedirect(),
)


def crc32_hex(data: bytes) -> str:
    return f"{zlib.crc32(data) & 0xFFFFFFFF:08x}"


def looks_like_html(body: bytes) -> bool:
    head = body[:256].lstrip().lower()
    return head.startswith(b"<!doctype") or head.startswith(b"<html")


def http_get(path: str):
    url = BASE_URL + path
    req = urllib.request.Request(url, method="GET", headers={"User-Agent": "Lintara-Remote-Validator/1.0"})
    t0 = time.monotonic()
    try:
        with OPENER.open(req, timeout=TIMEOUT_SEC) as resp:
            body = resp.read()
            ms = int((time.monotonic() - t0) * 1000)
            return {
                "ok": True,
                "status": resp.status,
                "content_type": resp.headers.get("Content-Type", ""),
                "body": body,
                "ms": ms,
                "error": "",
            }
    except urllib.error.HTTPError as e:
        ms = int((time.monotonic() - t0) * 1000)
        body = e.read() if hasattr(e, "read") else b""
        return {
            "ok": False,
            "status": e.code,
            "content_type": e.headers.get("Content-Type", "") if e.headers else "",
            "body": body,
            "ms": ms,
            "error": f"HTTP {e.code} {e.reason}",
        }
    except Exception as e:
        ms = int((time.monotonic() - t0) * 1000)
        return {
            "ok": False,
            "status": 0,
            "content_type": "",
            "body": b"",
            "ms": ms,
            "error": str(e),
        }


def check_package(fname: str):
    with open(os.path.join(MANIFESTS_DIR, fname), "r", encoding="utf-8") as f:
        local_m = json.load(f)
    pkg_id = local_m["id"]
    size_key = pkg_id.split("-")[1]
    with open(os.path.join(RAW_DIR, f"test_{size_key}.bin"), "rb") as f:
        orig_bin = f.read()

    rm = http_get(f"/manifests/{fname}")
    if not rm["ok"] or rm["status"] != 200 or looks_like_html(rm["body"]):
        return (pkg_id, rm["status"], local_m["count"], 0, local_m["size"], 0, local_m["crc32"], "-", "FAIL", f"manifest {rm['status']}")
    try:
        remote_m = json.loads(rm["body"].decode("utf-8"))
    except Exception as pe:
        return (pkg_id, rm["status"], local_m["count"], 0, local_m["size"], 0, local_m["crc32"], "-", "FAIL", f"json err: {pe}")

    manifest_ok = (remote_m == local_m)
    reconstructed = bytearray()
    chunks_ok = 0
    missing = 0
    for i in range(remote_m["count"]):
        rc = http_get(f"/payloads/{pkg_id}/{i:04d}.txt")
        if not rc["ok"] or rc["status"] != 200 or looks_like_html(rc["body"]):
            missing += 1
            continue
        try:
            b64_text = rc["body"].decode("ascii")
            if "\n" in b64_text or "\r" in b64_text or " " in b64_text:
                continue
            decoded = base64.b64decode(b64_text, validate=True)
            if crc32_hex(decoded) != remote_m["chunkCrc"][i]:
                continue
            if i < remote_m["count"] - 1 and len(decoded) != remote_m["chunkSize"]:
                continue
            reconstructed.extend(decoded)
            chunks_ok += 1
        except Exception:
            continue

    rec_bytes = bytes(reconstructed)
    rec_crc = crc32_hex(rec_bytes) if rec_bytes else "-"
    pkg_ok = manifest_ok and chunks_ok == remote_m["count"] and rec_bytes == orig_bin and rec_crc == remote_m["crc32"]
    note = "" if pkg_ok else (f"{missing} chunk(s) 404/HTML" if missing else "integrity mismatch")
    return (pkg_id, rm["status"], remote_m["count"], chunks_ok, remote_m["size"], len(rec_bytes), remote_m["crc32"], rec_crc, "PASS" if pkg_ok else "FAIL", note)


def main():
    t_start = time.monotonic()
    # 1. Health endpoint
    h = http_get("/health.txt")
    health_body = h["body"].decode("utf-8", errors="replace").strip() if h["ok"] else ""
    health_ok = h["ok"] and h["status"] == 200 and not looks_like_html(h["body"]) and health_body == "LINTARA_OK"
    print(f"[HEALTH] {'PASS' if health_ok else 'FAIL'} status={h['status']} len={len(h['body'])} body={health_body!r} {h['ms']}ms", flush=True)

    # 2. HTTP size probes
    probe_rows = []
    for sz in [256, 512, 1024, 2048, 4096, 8192]:
        with open(os.path.join(PROBES_DIR, f"probe_{sz}.txt"), "rb") as f:
            expected = f.read()
        r = http_get(f"/probes/probe_{sz}.txt")
        is_html = looks_like_html(r["body"])
        ok = r["ok"] and r["status"] == 200 and not is_html and r["body"] == expected
        probe_rows.append((sz, r["status"], r["content_type"], len(r["body"]), crc32_hex(r["body"]) if ok else "-", r["ms"], "PASS" if ok else "FAIL"))
        print(f"[PROBE {sz:4d}B] {'PASS' if ok else 'FAIL'} status={r['status']} len={len(r['body'])} ct={r['content_type']} {r['ms']}ms", flush=True)

    # 3. Manifests + all chunks (bounded concurrency)
    manifest_files = sorted(f for f in os.listdir(MANIFESTS_DIR) if f.endswith(".json"))
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
        manifest_rows = list(ex.map(check_package, manifest_files))

    total_chunks = sum(r[2] for r in manifest_rows)
    total_chunks_ok = sum(r[3] for r in manifest_rows)
    total_manifests_ok = sum(1 for r in manifest_rows if r[8] == "PASS")
    for r in manifest_rows:
        print(f"[PKG {r[0]:12s}] {r[8]} chunks={r[3]}/{r[2]} crc={r[7]} {r[9]}", flush=True)

    # 4. Negative fixtures
    neg_rows = []
    for fname in sorted(os.listdir(NEG_DIR)):
        with open(os.path.join(NEG_DIR, fname), "rb") as f:
            local_body = f.read()
        r = http_get(f"/fixtures/neg/{fname}")
        exact = r["ok"] and r["status"] == 200 and not looks_like_html(r["body"]) and r["body"] == local_body
        behavior = "MISMATCH"
        if exact:
            if fname == "bad_crc.json":
                behavior = "EXPECTED_REJECT (crc=deadbeef)"
            elif fname == "bad_version.json":
                behavior = "EXPECTED_REJECT (v=99)"
            elif fname == "missing_chunk.json":
                m = json.loads(r["body"].decode("utf-8"))
                missing = http_get(f"/payloads/{m['id']}/0000.txt")
                behavior = f"EXPECTED_404 (chunk status={missing['status']})" if missing["status"] == 404 else f"UNEXPECTED ({missing['status']})"
            elif fname == "wrong_order.json":
                behavior = "EXPECTED_REJECT (swapped chunkCrc)"
            elif fname == "invalid_b64.txt":
                try:
                    base64.b64decode(r["body"].decode("ascii"), validate=True)
                    behavior = "UNEXPECTED_VALID"
                except Exception:
                    behavior = "EXPECTED_REJECT (invalid base64)"
            elif fname == "truncated.txt":
                behavior = f"EXPECTED_REJECT (truncated {len(r['body'])} chars)"
        ok = exact and behavior.startswith("EXPECTED_")
        neg_rows.append((fname, r["status"], len(r["body"]), behavior, "PASS" if ok else "FAIL"))
        print(f"[NEG {fname:20s}] {'PASS' if ok else 'FAIL'} status={r['status']} {behavior}", flush=True)

    probes_ok = sum(1 for r in probe_rows if r[6] == "PASS")
    negs_ok = sum(1 for r in neg_rows if r[4] == "PASS")
    all_ok = health_ok and probes_ok == len(probe_rows) and total_manifests_ok == len(manifest_files) and negs_ok == len(neg_rows)
    elapsed_s = time.monotonic() - t_start

    lines = [
        "# Lintara — Remote Fixture Validation Report",
        "",
        f"- **Base URL**: `{BASE_URL}`",
        f"- **Overall Result**: **{'PASS' if all_ok else 'PARTIAL / FAIL'}**",
        f"- **Elapsed**: `{elapsed_s:.1f} s`",
        f"- **Health Check (`/health.txt`)**: **{'PASS' if health_ok else 'FAIL'}** (HTTP `{h['status']}`, `{len(h['body'])}` B, body `{health_body}`, `{h['ms']}` ms)",
        f"- **HTTP Probes Verified**: `{probes_ok}/{len(probe_rows)}`",
        f"- **Manifests Verified (full chunk reconstruction + CRC32)**: `{total_manifests_ok}/{len(manifest_files)}`",
        f"- **Payload Chunks Verified**: `{total_chunks_ok}/{total_chunks}`",
        f"- **Negative Fixtures Verified**: `{negs_ok}/{len(neg_rows)}`",
        "",
    ]
    if not all_ok:
        lines += [
            "> [!WARNING]",
            "> **Partial deployment detected on the live server.** Missing files return HTTP `404` (`text/html`).",
            "> Re-deploying the complete `exports/lintara-transfer-fixtures.zip` (`763,010` B) will resolve all missing probes/chunks.",
            "",
        ]
    lines += [
        "## HTTP Size Probes",
        "",
        "| Size (B) | HTTP | Content-Type | Actual (B) | CRC32 | Latency (ms) | Result |",
        "|---|---|---|---|---|---|---|",
    ]
    for sz, st, ct, actual, crc, ms, res in probe_rows:
        lines.append(f"| {sz} | {st} | `{ct}` | {actual} | `{crc}` | {ms} | **{res}** |")
    lines += [
        "",
        "## Package Manifests & Chunk Reconstruction",
        "",
        "| Package ID | HTTP | Chunks OK | Expected (B) | Reconstructed (B) | Expected CRC32 | Actual CRC32 | Result | Note |",
        "|---|---|---|---|---|---|---|---|---|",
    ]
    for pkg_id, st, cnt, ok_cnt, exp_sz, act_sz, exp_crc, act_crc, res, note in manifest_rows:
        lines.append(f"| `{pkg_id}` | {st} | {ok_cnt}/{cnt} | {exp_sz} | {act_sz} | `{exp_crc}` | `{act_crc}` | **{res}** | {note} |")
    lines += [
        "",
        "## Negative Fixtures",
        "",
        "| Fixture | HTTP | Bytes | Expected Failure Behavior | Result |",
        "|---|---|---|---|---|",
    ]
    for fname, st, blen, beh, res in neg_rows:
        lines.append(f"| `{fname}` | {st} | {blen} | {beh} | **{res}** |")

    os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    print(f"\nSUMMARY: {'PASS' if all_ok else 'PARTIAL/FAIL'} | health={health_ok} probes={probes_ok}/{len(probe_rows)} manifests={total_manifests_ok}/{len(manifest_files)} chunks={total_chunks_ok}/{total_chunks} neg={negs_ok}/{len(neg_rows)} elapsed={elapsed_s:.1f}s", flush=True)
    print(f"Report written to: {REPORT_PATH}", flush=True)
    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
