'use client';

import Link from 'next/link';
import { ClubLogo } from '@/components/brand/ClubLogo';
import { DondeVerGuide } from '@/components/living-room/DondeVerGuide';
import { ligaMxClubIdFromAbbr } from '@/config/ligaMxLogos';
import { useDeviceTimeZone } from '@/lib/client/useDeviceTimeZone';
import { useJornadaOverview } from '@/lib/client/useJornadaOverview';
import { useLiguillaBoard } from '@/lib/client/useLiguillaBoard';
import { LIGUILLA_RULES } from '@/lib/liguillaCopy';
import {
  liguillaEliminated,
  type LiguillaBoard,
  type LiguillaRoundBoard,
} from '@/lib/sports/liguilla';
import type { LiguillaPayload } from '@/lib/sports/liguillaBoard';
import { SeriesCard } from './LiguillaParts';

const ROUND_NOTE: Record<LiguillaRoundBoard['state'], string> = {
  pending: 'Por jugar',
  active: 'En curso',
  done: 'Sellada',
};

function leadLine(board: LiguillaBoard): string {
  if (board.champion) return `${board.champion.name} es campeón del Apertura 2026.`;
  const round = board.rounds.find((r) => r.round === board.current);
  if (!round) return 'Ida y vuelta. Avanza el global. En empate, el mejor sembrado.';
  const open = round.series.filter((s) => s.status !== 'post' && s.status !== 'tbd').length;
  if (board.today.length) {
    return `Hoy se juega${board.today.length === 1 ? '' : 'n'} ${board.today.length} partido${board.today.length === 1 ? '' : 's'} de ${round.label.toLowerCase()}. ${open} serie${open === 1 ? '' : 's'} por definir.`;
  }
  if (round.state === 'pending') return `${round.label}: cruces y horarios en cuanto cierre la ronda anterior.`;
  return `${round.label}. ${open} serie${open === 1 ? '' : 's'} por definir. El cuadro completo, de cuartos a la final.`;
}

function Seeds({ board }: { board: LiguillaBoard }) {
  const out = liguillaEliminated(board);
  return (
    <ol className="lq-seeds" data-testid="liguilla-seeds">
      {board.seeds.map((s) => {
        const slug = ligaMxClubIdFromAbbr(s.abbr);
        const body = (
          <>
            <span className="lq-seed-n">{s.seed}</span>
            <ClubLogo abbr={s.abbr} clubId={slug} name={s.name} size="sm" />
            <span className="lq-seed-name">{s.name}</span>
            <span className="lq-seed-pts">{s.pts} pts</span>
          </>
        );
        return (
          <li key={s.abbr} className={out.has(s.abbr) ? 'lq-seed is-out' : 'lq-seed'}>
            {slug ? (
              <Link href={`/club/${slug}`} className="lq-seed-row">
                {body}
              </Link>
            ) : (
              <span className="lq-seed-row">{body}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function RoundBlock({ round, tz, now }: { round: LiguillaRoundBoard; tz: string; now: boolean }) {
  return (
    <section
      className={['lq-round', now ? 'is-now' : ''].filter(Boolean).join(' ')}
      id={round.round}
      data-testid={`liguilla-round-${round.round}`}
    >
      <header className="lq-round-head">
        <h2 className="lq-round-label">{round.label}</h2>
        <p className="lq-round-note">
          {now && round.state !== 'done' ? 'Ahora · ' : ''}
          {ROUND_NOTE[round.state]}
        </p>
      </header>
      {round.series.length ? (
        <div className="hl-series">
          {round.series.map((s) => (
            <SeriesCard key={s.key} series={s} tz={tz} variant="home" />
          ))}
        </div>
      ) : (
        <p className="lq-round-note">Fechas y cruces en cuanto cierre la ronda anterior.</p>
      )}
    </section>
  );
}

/** Full cuadro. The series rows are the same cards as the homepage board. */
export function LiguillaRoom({ initial }: { initial: LiguillaPayload | null }) {
  const board = useLiguillaBoard(initial);
  const tz = useDeviceTimeZone();
  const { payload: jornada } = useJornadaOverview();

  if (!board) {
    return (
      <p className="af-tele py-16" data-testid="liguilla-loading">
        Cargando Liguilla…
      </p>
    );
  }

  const live = jornada?.live ?? [];
  const upcoming = jornada?.upcoming ?? [];
  const postponed = jornada?.postponed ?? [];
  const showGuide = live.length > 0 || upcoming.length > 0 || postponed.length > 0;

  return (
    <div data-testid="page-liguilla">
      <div className="hl-board">
        <div className="hl-board-inner">
          <header className="hl-board-head">
            <div className="hl-board-top">
              <p className="hl-board-kicker">AF://LIGUILLA · APERTURA 2026</p>
              {showGuide ? (
                <a href="#donde-ver" className="hl-board-cuadro">
                  Dónde ver →
                </a>
              ) : null}
            </div>
            <h1 className="hl-board-title">Liguilla</h1>
            <p className="hl-board-lead lq-lead">{leadLine(board)}</p>
            <ol className="lq-index" aria-label="Fases de la Liguilla">
              {board.rounds.map((r) => (
                <li key={r.round} className={r.round === board.current ? 'is-now' : undefined}>
                  <a href={`#${r.round}`}>{r.label}</a>
                </li>
              ))}
            </ol>
          </header>

          {board.rounds.map((r) => (
            <RoundBlock key={r.round} round={r} tz={tz} now={r.round === board.current} />
          ))}
        </div>
      </div>

      {showGuide ? (
        <div className="bg-bg-1 px-4 py-12 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-6xl">
            <DondeVerGuide
              jornadaNum={jornada?.number}
              live={live}
              upcoming={upcoming}
              postponed={postponed}
              tz={tz}
              showRitual={false}
            />
          </div>
        </div>
      ) : null}

      <section className="hl-board" id="formato">
        <div className="hl-board-inner lq-split">
          <div>
            <p className="hl-board-kicker">AF://FORMATO</p>
            <h2 className="lq-round-label">Cómo se juega</h2>
            <ul className="lq-rules">
              {LIGUILLA_RULES.map((r) => (
                <li key={r.title}>
                  <strong>{r.title}</strong>
                  <span>{r.body}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="hl-board-kicker">AF://SEMBRADOS</p>
            <h2 className="lq-round-label">Los 8 de la fiesta</h2>
            <Seeds board={board} />
          </div>
        </div>
      </section>
    </div>
  );
}
