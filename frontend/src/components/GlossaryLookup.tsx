import { AnimatePresence, motion } from 'motion/react';
import { CircleAlert, ExternalLink, Search } from 'lucide-react';
import { Pill, SPRING } from './Bits';
import { Tick } from './ActionItems';
import type { Lookup } from '../lib/types';

// Fifth pass. Unlike action items, nothing here is extracted from the transcript alone - each
// term was looked up on the web just now, so every row carries a confidence badge and, where
// Gemini's grounding returned one, the page it checked against.
export function GlossaryLookup({
  lookup,
  working,
  onToggle,
  finished,
}: {
  lookup: Lookup | null;
  working: boolean;
  onToggle: (n: number, on: boolean) => void;
  finished: boolean;
}) {
  if (!lookup) {
    return (
      <Empty>
        {!finished
          ? 'Waiting for the corrected transcript…'
          : 'Press "Look up unfamiliar terms" above to search the web for orgs, products and acronyms this transcript assumes you already know.'}
      </Empty>
    );
  }
  if (lookup.failed) {
    return (
      <div className="m-5 flex items-start gap-3 rounded-lg border border-warn/30 bg-warn/8 px-4 py-3.5">
        <CircleAlert size={17} className="mt-px shrink-0 text-warn" />
        <p className="text-[13px] leading-relaxed text-ink">
          <span className="font-semibold">The lookup pass failed.</span> {lookup.failed}
          <span className="mt-1 block text-dim">
            Nothing else is affected — press Look up again to retry.
          </span>
        </p>
      </div>
    );
  }
  if (working) {
    return (
      <div className="flex items-center gap-2.5 p-6 text-[13px] text-dim">
        <motion.span
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          className="flex items-center gap-1.5 text-brand"
        >
          <Search size={13} />
        </motion.span>
        Searching the web for unfamiliar terms…
      </div>
    );
  }
  if (lookup.done && lookup.terms.length === 0) {
    return <Empty>Nothing unfamiliar found — every org, product and acronym here was already known.</Empty>;
  }

  return (
    <div className="space-y-6 p-6">
      <section>
        <H>Proposed glossary entries</H>
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {lookup.terms.map((t, n) => (
              <motion.li
                key={`${n}-${t.term}`}
                layout
                initial={{ opacity: 0, y: 14, filter: 'blur(5px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ ...SPRING, delay: Math.min(n * 0.05, 0.4) }}
                whileHover={{ y: -2 }}
                className={`rounded-xl border border-edge bg-surface px-4 py-3.5 shadow-xs transition-all hover:shadow-sm ${
                  t.on ? '' : 'opacity-45'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <Tick on={t.on} onChange={(v) => onToggle(n, v)}>
                    {t.term}
                  </Tick>
                  <Pill tone={t.confidence === 'confirmed' ? 'good' : 'warn'}>
                    {t.confidence === 'confirmed' ? 'Confirmed' : 'Uncertain'}
                  </Pill>
                </div>
                <p className="mt-2 ml-8 text-[13.5px] leading-relaxed text-dim">{t.definition}</p>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </section>

      {lookup.sources.length > 0 && (
        <section>
          <H>Pages checked</H>
          <ul className="space-y-1.5">
            {lookup.sources.map((s) => (
              <li key={s.uri}>
                <a
                  href={s.uri}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[12.5px] text-dim hover:text-brand hover:underline"
                >
                  <ExternalLink size={11} className="shrink-0" />
                  <span className="truncate">{s.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function H({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3.5 text-[11px] font-semibold tracking-[0.08em] text-faint uppercase">
      {children}
    </h2>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="p-6 text-[13.5px] text-dim">{children}</p>;
}
