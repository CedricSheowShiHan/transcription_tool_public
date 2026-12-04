"""Fifth pass: finds organisations, products and acronyms a transcript assumes the reader
already knows, and uses Gemini's built-in Google Search grounding to draft a one-line glossary
definition for each - no separate search API or key.

Same shape as agent.py and memo.py: proposes only. Nothing reaches memory/glossary.txt until
the operator approves it via commit(), same as agent.commit() and memo.commit() write nothing
until the operator approves the agent and memo passes.
"""
import asyncio
import json

from google import genai
from google.genai import types

from cleaner import MODEL, RETRIES, TEMPERATURE, THINKING_LEVEL, _fatal, _why
import memory
from prompts import build_lookup_system, build_lookup_user

LOOKUP_MAX_TOKENS = 8000
MAX_TERMS = 15  # a transcript proposing more than this is a sign the model over-triggered

_TAG_START = "<terms>"
_TAG_END = "</terms>"


def _parse_terms(raw: str) -> list[dict]:
    """Parse the <terms>[...]</terms> block. Never raises: malformed output yields no terms."""
    raw = raw.strip()
    start, end = raw.find(_TAG_START), raw.find(_TAG_END)
    if start == -1 or end == -1 or end < start:
        return []
    body = raw[start + len(_TAG_START):end].strip()
    if not body:
        return []
    try:
        parsed = json.loads(body)
    except json.JSONDecodeError:
        return []
    if not isinstance(parsed, list):
        return []
    out = []
    for t in parsed[:MAX_TERMS]:
        if not isinstance(t, dict):
            continue
        term = (t.get("term") or "").strip()
        definition = (t.get("definition") or "").strip()
        if term and definition:
            confidence = (t.get("confidence") or "").strip()
            out.append({"term": term, "definition": definition,
                        "confidence": confidence if confidence in ("confirmed", "uncertain")
                        else "uncertain"})
    return out


def _sources(resp) -> list[dict]:
    """Pages Gemini actually grounded on, so the operator can sanity-check a definition."""
    out, seen = [], set()
    for cand in resp.candidates or []:
        meta = getattr(cand, "grounding_metadata", None)
        for chunk in (meta.grounding_chunks or []) if meta else []:
            web = getattr(chunk, "web", None)
            if web and web.uri and web.uri not in seen:
                seen.add(web.uri)
                out.append({"title": web.title or web.uri, "uri": web.uri})
    return out


def _known_terms() -> list[str]:
    """What the pipeline already knows, so it is not re-proposed: glossary lines plus the
    organisations already on the people roster."""
    lines = [ln.strip() for ln in memory.read_glossary().splitlines() if ln.strip()]
    orgs = {p["org"].strip() for p in memory.load()["people"] if p.get("org", "").strip()}
    return lines + sorted(orgs)


async def propose(cleaned: str, glossary: str = ""):
    """Yields lookup_* events. Never raises; failures end in lookup_error, same as agent/memo."""
    yield {"type": "lookup_start"}
    if not cleaned.strip():
        yield {"type": "lookup_error", "message": "Nothing to read."}
        return

    client = genai.Client()
    config = types.GenerateContentConfig(
        tools=[types.Tool(google_search=types.GoogleSearch())],
        system_instruction=build_lookup_system(glossary),
        max_output_tokens=LOOKUP_MAX_TOKENS,
        temperature=TEMPERATURE,
        thinking_config=None if THINKING_LEVEL is None
        else types.ThinkingConfig(thinking_level=THINKING_LEVEL),
    )
    contents = build_lookup_user(cleaned, _known_terms())
    usage = {"input": 0, "output": 0}

    for attempt in range(RETRIES + 1):
        try:
            resp = await client.aio.models.generate_content(model=MODEL, contents=contents,
                                                             config=config)
            if u := resp.usage_metadata:
                usage["input"] += u.prompt_token_count or 0
                usage["output"] += (u.candidates_token_count or 0) + (u.thoughts_token_count or 0)
            yield {"type": "lookup_end", "terms": _parse_terms(resp.text or ""),
                   "sources": _sources(resp), "tokens": usage}
            return
        except Exception as e:
            why = _why(e)
            if _fatal(e) or attempt == RETRIES:
                yield {"type": "lookup_error", "message": why}
                return
            yield {"type": "lookup_retry", "attempt": attempt + 2, "of": RETRIES + 1, "error": why}
            await asyncio.sleep(3 * 2 ** attempt)


def commit(terms: list[dict]) -> dict:
    """Append operator-approved entries to memory/glossary.txt. Skips a line already present."""
    current = memory.read_glossary()
    seen = {ln.strip().lower() for ln in current.splitlines() if ln.strip()}
    added = []
    for t in terms:
        term = (t.get("term") or "").strip()
        if not term:
            continue
        definition = (t.get("definition") or "").strip()
        line = f"{term} - {definition}" if definition else term
        if line.strip().lower() in seen:
            continue
        seen.add(line.strip().lower())
        added.append(line)
    if not added:
        return {"added": 0, "glossary": current}
    prefix = current.rstrip("\n") + "\n" if current.strip() else ""
    saved = memory.write_glossary(prefix + "\n".join(added) + "\n")
    return {"added": len(added), "glossary": saved}
