// What the model returns per flag: `corrected` is matched verbatim against the cleaned text
// to find where it goes, the same way agent.py's `source_quote` is checked against the
// transcript rather than trusting a character offset the model would have to compute itself.
export interface RawFlag {
  original: string;
  corrected: string;
  reason: string;
}

export interface Flag {
  id: number;
  fail: boolean;
  located: boolean;  // false when `corrected` couldn't be found verbatim - still listed, no jump
  para: number;
  ts: string;
  before: string;
  original: string;
  why: string;
}

export interface ScanState {
  para: number;
  ts: string;
  flag: number;
}

export interface Chunk {
  orig: string;
  ow: number;
  text: string;
  done: boolean;
  error: string;
  rawFlags: RawFlag[];
}

export interface Item {
  title: string;
  owner: string;
  detail: string;
  due: string;
  blocking: boolean;
  source_quote: string;
  on: boolean;
}

export interface Question {
  question: string;
  raised_by: string;
  why_open: string;
  on: boolean;
}

export interface Agent {
  summary: string;
  items: Item[];
  questions: Question[];
  log: [string, string][];
  done: boolean;
  failed?: string;
}

export type Phase = 'idle' | 'cleaning' | 'agent' | 'memo' | 'learning' | 'done' | 'stopped' | 'error';

export interface Decision {
  title: string;
  recommend: string;
  why: string;
  owner: string;
  by_when: string;
  blocks: string;
}

export interface Memo {
  decisions: Decision[];
  consequences: string;
  log: [string, string][];
  done: boolean;
  failed?: string;
}

export interface LookupTerm {
  term: string;
  definition: string;
  confidence: 'confirmed' | 'uncertain';
  on: boolean;
}

export interface LookupSource {
  title: string;
  uri: string;
}

export interface Lookup {
  terms: LookupTerm[];
  sources: LookupSource[];
  done: boolean;
  failed?: string;
}

export interface Person {
  name: string;
  org: string;
  role: string;
  aliases: string[];
  notes: string[];
  meetings: number;
  seen_in: string[];
  pinned?: boolean;   // corrected by hand; later runs may not rename it
}

// A hand edit. `new_name` is the name as the operator wants it spelled; the rest replace what
// the model wrote, and an omitted alias is one the operator says is a different person.
export interface PersonEdit {
  new_name: string;
  org?: string;
  role?: string;
  note?: string;
  aliases?: string[];
}

// Mirrors runs.py's _summary(): one row in the run history table.
export type RunStatus = 'completed' | 'cleaned' | 'exception';

export interface RunSummary {
  id: string;
  filename: string;
  timestamp: string;
  model: string;
  chunks: number;
  chunks_done: number;
  failed_chunks: number[];
  flag_count: number;
  tokens: { input: number; output: number };
  elapsed_s: number;
  status: RunStatus;
  items: number;
  questions: number;
  decisions: number;
  has_memo: boolean;
}

// Read-only shapes: same fields as Item/Question, minus the `on` toggle that only exists
// while a run is live in App.tsx's in-memory agent state.
export interface RunItem {
  title: string; owner: string; detail: string; due: string;
  blocking: boolean; source_quote: string;
}
export interface RunQuestion {
  question: string; raised_by: string; why_open: string;
}

// Mirrors runs.py's get_run(): everything known about one run, for the detail sheet.
export interface RunDetail extends RunSummary {
  meta: Record<string, unknown>;
  input: string;
  output: string;
  flags: { original: string; corrected: string; reason: string; chunk: number }[];
  actions: { summary: string; items: RunItem[]; questions: RunQuestion[] } | null;
  memo: { decisions: Decision[]; consequences: string } | null;
}
