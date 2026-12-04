import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Download, FolderOpen, Loader2 } from 'lucide-react';
import { Card, Pill, Stat } from '../Bits';
import { num, clock } from '../../lib/scan';
import type { RunStatus, RunSummary } from '../../lib/types';
import { STATUS_META } from './statusMeta';
import { RunDetailSheet } from './RunDetailSheet';

type Filter = 'all' | RunStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'completed', label: 'Completed' },
  { value: 'cleaned', label: 'Pending review' },
  { value: 'exception', label: 'Exception' },
];

function csvCell(v: string | number) {
  return `"${String(v).replaceAll('"', '""')}"`;
}

function buildCsv(rows: RunSummary[]): string {
  const header = ['Status', 'Run', 'Filename', 'Chunks done', 'Flags', 'Items', 'Decisions', 'Tokens', 'Elapsed (s)', 'Date'];
  const lines = rows.map((r) => [
    STATUS_META[r.status].label, r.id, r.filename, `${r.chunks_done}/${r.chunks}`,
    r.flag_count, r.items, r.decisions, r.tokens.input + r.tokens.output, r.elapsed_s, r.timestamp,
  ].map(csvCell));
  return [header.map(csvCell), ...lines].join('\n');
}

export function RunsView() {
  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    fetch('/runs')
      .then((r) => r.json())
      .then((d) => setRuns(d.runs ?? []))
      .catch(() => setError('Could not load run history.'));
  }, []);

  const filtered = useMemo(
    () => (runs ?? []).filter((r) => filter === 'all' || r.status === filter),
    [runs, filter],
  );

  const totals = useMemo(() => {
    const all = runs ?? [];
    return {
      runs: all.length,
      flags: all.reduce((n, r) => n + r.flag_count, 0),
      items: all.reduce((n, r) => n + r.items, 0),
      decisions: all.reduce((n, r) => n + r.decisions, 0),
      tokens: all.reduce((n, r) => n + r.tokens.input + r.tokens.output, 0),
    };
  }, [runs]);

  function exportCsv() {
    const blob = new Blob([buildCsv(filtered)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: `runs-${filter}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeLabel = FILTERS.find((f) => f.value === filter)?.label ?? 'All statuses';

  return (
    <div className="mx-auto max-w-[105rem] px-6 pb-14">
      <header className="py-7">
        <h1 className="text-[17px] font-semibold tracking-tight text-ink">Run history</h1>
        <p className="mt-0.5 text-[12.5px] text-dim">Every transcript this pipeline has processed, read from runs/</p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat label="Runs" value={<>{totals.runs}</>} />
        <Stat label="Flags raised" value={num(totals.flags)} />
        <Stat label="Items approved" value={num(totals.items)} />
        <Stat label="Decisions recorded" value={num(totals.decisions)} />
        <Stat label="Tokens used" value={num(totals.tokens)} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="relative">
          <button
            onClick={() => setFilterOpen((o) => !o)}
            className="inline-flex items-center gap-2 rounded-lg border border-edge bg-surface px-3.5 py-2 text-[13px] font-medium text-ink shadow-xs hover:bg-sunken"
          >
            {activeLabel}
            <ChevronDown size={14} className="text-faint" />
          </button>
          <AnimatePresence>
            {filterOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setFilterOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.12 }}
                  className="absolute left-0 z-20 mt-1.5 w-48 overflow-hidden rounded-lg border border-edge bg-surface py-1 shadow-sm"
                >
                  {FILTERS.map((f) => (
                    <button
                      key={f.value}
                      onClick={() => {
                        setFilter(f.value);
                        setFilterOpen(false);
                      }}
                      className={`flex w-full items-center px-3.5 py-2 text-left text-[13px] hover:bg-sunken ${
                        filter === f.value ? 'font-medium text-ink' : 'text-dim'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <button
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="ml-auto inline-flex items-center gap-2 rounded-lg border border-edge bg-surface px-3.5 py-2 text-[13px] font-medium text-ink shadow-xs hover:bg-sunken disabled:pointer-events-none disabled:opacity-40"
        >
          <Download size={14} /> Export CSV
        </button>
      </div>

      <div className="mt-3">
        <Card bodyClass="overflow-auto">
          {error ? (
            <p className="px-5 py-10 text-center text-[13px] text-warn">{error}</p>
          ) : !runs ? (
            <div className="flex items-center justify-center gap-2 px-5 py-14 text-[13px] text-dim">
              <Loader2 size={14} className="animate-spin" /> Loading runs…
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-5 py-14 text-center">
              <span className="grid size-12 place-items-center rounded-xl bg-sunken text-faint">
                <FolderOpen size={20} />
              </span>
              <p className="text-[13px] text-dim">
                {runs.length === 0 ? 'No runs yet — start one from "New run".' : 'No runs match this filter.'}
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-edge text-[11px] font-medium tracking-wide text-faint uppercase">
                  <th className="px-5 py-3">Status</th>
                  <th className="px-0 py-3">Run</th>
                  <th className="px-0 py-3">Chunks</th>
                  <th className="px-0 py-3">Flags</th>
                  <th className="px-0 py-3">Items · Decisions</th>
                  <th className="px-0 py-3">Tokens</th>
                  <th className="px-0 py-3">Elapsed</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const s = STATUS_META[r.status];
                  return (
                    <tr
                      key={r.id}
                      onClick={() => setSelected(r.id)}
                      className="cursor-pointer border-b border-edge last:border-0 hover:bg-sunken"
                    >
                      <td className="px-5 py-3.5">
                        <Pill tone={s.tone}>
                          <s.icon size={12} /> {s.label}
                        </Pill>
                      </td>
                      <td className="px-0 py-3.5">
                        <div className="text-[13px] font-medium text-ink">{r.filename || r.id}</div>
                        <div className="font-mono text-[11px] text-faint">{r.id}</div>
                      </td>
                      <td className="px-0 py-3.5 text-[13px] text-dim">{r.chunks_done}/{r.chunks}</td>
                      <td className="px-0 py-3.5 text-[13px] text-dim">{r.flag_count}</td>
                      <td className="px-0 py-3.5 text-[13px] text-dim">{r.items} · {r.decisions}</td>
                      <td className="px-0 py-3.5 font-mono text-[12.5px] text-dim">{num(r.tokens.input + r.tokens.output)}</td>
                      <td className="px-0 py-3.5 text-[13px] text-dim">{clock(r.elapsed_s)}</td>
                      <td className="px-5 py-3.5 text-[12.5px] text-dim">
                        {new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <RunDetailSheet runId={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
