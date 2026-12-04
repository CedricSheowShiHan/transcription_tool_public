import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Download, Flag, Loader2, X } from 'lucide-react';
import { Btn, CopyBtn, Pill } from '../Bits';
import { num, clock } from '../../lib/scan';
import type { RunDetail } from '../../lib/types';
import { STATUS_META } from './statusMeta';

function download(name: string, type: string, body: string) {
  const a = Object.assign(document.createElement('a'), {
    download: name,
    href: URL.createObjectURL(new Blob([body], { type: `${type};charset=utf-8` })),
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-edge px-5 py-4">
      <h3 className="mb-3 text-[12px] font-semibold tracking-wide text-faint uppercase">{title}</h3>
      {children}
    </section>
  );
}

/** Read-only run detail, slid in from the right. Fetches `/runs/{id}` lazily when opened. */
export function RunDetailSheet({ runId, onClose }: { runId: string | null; onClose: () => void }) {
  const [detail, setDetail] = useState<RunDetail | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!runId) return;
    setDetail(null);
    setError('');
    fetch(`/runs/${runId}`)
      .then((r) => {
        if (!r.ok) throw new Error(r.statusText);
        return r.json();
      })
      .then(setDetail)
      .catch((e) => setError(e.message || 'Could not load this run.'));
  }, [runId]);

  const open = runId !== null;
  const status = detail ? STATUS_META[detail.status] : null;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/30"
          />
          <motion.div
            key="panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-edge bg-surface shadow-xl"
          >
            <header className="flex shrink-0 items-start justify-between gap-3 border-b border-edge px-5 py-4">
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold tracking-tight text-ink">
                  {detail?.filename || runId}
                </div>
                <div className="mt-0.5 font-mono text-[11.5px] text-dim">{runId}</div>
              </div>
              <button
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-dim hover:bg-sunken hover:text-ink"
              >
                <X size={16} />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {error && <p className="px-5 py-6 text-[13px] text-warn">{error}</p>}
              {!detail && !error && (
                <div className="flex items-center gap-2 px-5 py-6 text-[13px] text-dim">
                  <Loader2 size={14} className="animate-spin" /> Loading…
                </div>
              )}
              {detail && status && (
                <>
                  <div className="flex flex-wrap items-center gap-2 px-5 py-4">
                    <Pill tone={status.tone}>
                      <status.icon size={12} /> {status.label}
                    </Pill>
                    <span className="text-[11.5px] text-dim">
                      {new Date(detail.timestamp).toLocaleString()} · {detail.model}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 px-5 pb-2">
                    <div className="rounded-lg bg-sunken px-3 py-2">
                      <div className="text-[10.5px] text-faint uppercase">Chunks</div>
                      <div className="text-[14px] font-semibold text-ink">
                        {detail.chunks_done}/{detail.chunks}
                      </div>
                    </div>
                    <div className="rounded-lg bg-sunken px-3 py-2">
                      <div className="text-[10.5px] text-faint uppercase">Tokens</div>
                      <div className="text-[14px] font-semibold text-ink">
                        {num(detail.tokens.input + detail.tokens.output)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-sunken px-3 py-2">
                      <div className="text-[10.5px] text-faint uppercase">Elapsed</div>
                      <div className="text-[14px] font-semibold text-ink">{clock(detail.elapsed_s)}</div>
                    </div>
                  </div>

                  {detail.failed_chunks.length > 0 && (
                    <Section title="Failed chunks">
                      <p className="text-[13px] text-warn">
                        Chunk{detail.failed_chunks.length > 1 ? 's' : ''}{' '}
                        {detail.failed_chunks.join(', ')} kept their original text — cleanup failed
                        after every retry.
                      </p>
                    </Section>
                  )}

                  {detail.actions && (
                    <Section
                      title={`Action items · ${detail.actions.items.length}`}
                    >
                      {detail.actions.summary && (
                        <p className="mb-3 text-[13px] leading-relaxed text-ink">{detail.actions.summary}</p>
                      )}
                      {detail.actions.items.length === 0 ? (
                        <p className="text-[13px] text-dim">No action items were approved for this run.</p>
                      ) : (
                        <ul className="space-y-2.5">
                          {detail.actions.items.map((it, i) => (
                            <li key={i} className="rounded-lg border border-edge bg-sunken px-3.5 py-3">
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-[13px] font-medium text-ink">{it.title}</span>
                                {it.blocking && <Pill tone="warn">blocks</Pill>}
                              </div>
                              <div className="mt-1 text-[11.5px] text-dim">
                                {it.owner}
                                {it.due ? ` · due ${it.due}` : ''}
                              </div>
                              {it.detail && <p className="mt-1.5 text-[12.5px] text-dim">{it.detail}</p>}
                            </li>
                          ))}
                        </ul>
                      )}
                      {detail.actions.questions.length > 0 && (
                        <div className="mt-4">
                          <h4 className="mb-2 text-[11.5px] font-semibold text-dim">Open questions</h4>
                          <ul className="space-y-1.5">
                            {detail.actions.questions.map((q, i) => (
                              <li key={i} className="text-[12.5px] text-ink">
                                {q.question}
                                {q.raised_by && <span className="text-dim"> — {q.raised_by}</span>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </Section>
                  )}

                  {detail.memo && (
                    <Section title={`Decision memo · ${detail.memo.decisions.length}`}>
                      <ul className="space-y-3">
                        {detail.memo.decisions.map((d, i) => (
                          <li key={i} className="rounded-lg border border-edge bg-sunken px-3.5 py-3">
                            <div className="text-[13px] font-medium text-ink">{d.title}</div>
                            <div className="mt-1 text-[12.5px] text-dim">
                              <span className="font-medium text-ink">Recommend:</span> {d.recommend}
                            </div>
                            {(d.owner || d.by_when) && (
                              <div className="mt-1 text-[11.5px] text-faint">
                                {[d.owner, d.by_when].filter(Boolean).join(' · ')}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                      {detail.memo.consequences && (
                        <p className="mt-3 text-[12.5px] leading-relaxed text-dim">
                          <span className="font-medium text-ink">If nothing is done: </span>
                          {detail.memo.consequences}
                        </p>
                      )}
                    </Section>
                  )}

                  {detail.flags.length > 0 && (
                    <Section title={`Flags raised · ${detail.flags.length}`}>
                      <ul className="space-y-1.5">
                        {detail.flags.slice(0, 20).map((f, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-[12px] text-dim">
                            <Flag size={11} className="mt-0.5 shrink-0 text-faint" />
                            <span>
                              <span className="text-ink">{f.original}</span> → {f.corrected}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {detail.flags.length > 20 && (
                        <p className="mt-2 text-[11.5px] text-faint">
                          +{detail.flags.length - 20} more in flags.json
                        </p>
                      )}
                    </Section>
                  )}

                  <Section title="Cleaned transcript">
                    <div className="flex items-center gap-2">
                      <CopyBtn text={() => detail.output} label="Copy" />
                      <Btn
                        tone="ghost"
                        onClick={() => download(`${detail.id}.md`, 'text/markdown', detail.output)}
                      >
                        <Download size={13} /> .md
                      </Btn>
                    </div>
                    <pre className="mt-3 max-h-72 overflow-auto rounded-lg bg-sunken p-3 text-[12px] leading-relaxed whitespace-pre-wrap text-dim">
                      {detail.output || '(empty)'}
                    </pre>
                  </Section>
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
