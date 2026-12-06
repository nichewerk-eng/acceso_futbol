'use client';

import Link from 'next/link';
import { DondeVerGuide } from '@/components/living-room/DondeVerGuide';
import { useDeviceTimeZone } from '@/lib/client/useDeviceTimeZone';
import { useJornadaOverview } from '@/lib/client/useJornadaOverview';
import { type LiguillaBoard } from '@/lib/sports/liguilla';
import { SeriesCard } from './LiguillaParts';

function leadLine(board: LiguillaBoard): string {
  if (board.champion) return `${board.champion.name} es campeón del Apertura 2026.`;
  const round = board.rounds.find((r) => r.round === board.current);
  if (!round) return 'Ida y vuelta, marcador global y dónde ver cada partido.';
  const open = round.series.filter((s) => s.status !== 'post' && s.status !== 'tbd').length;
  const live = round.series.filter((s) => s.status === 'live').length;
  if (live) return `${live} serie${live === 1 ? '' : 's'} en juego ahora. El global se mueve en vivo.`;
  if (board.today.length) {
    return `Hoy se juega${board.today.length === 1 ? '' : 'n'} ${board.today.length} partido${board.today.length === 1 ? '' : 's'} de ${round.label.toLowerCase()}. ${open} serie${open === 1 ? '' : 's'} por definir.`;
  }
  if (round.state === 'pending') return `${round.label}: cruces y horarios en cuanto cierre la ronda anterior.`;
  return `${open} serie${open === 1 ? '' : 's'} por definir en ${round.label.toLowerCase()}.`;
}

/** Home block for the Liguilla: replaces the jornada board while the playoff runs. */
export function HomeLiguilla({ board }: { board: LiguillaBoard }) {
  const tz = useDeviceTimeZone();
  const { payload: jornada } = useJornadaOverview();
  const round = board.rounds.find((r) => r.round === board.current) ?? board.rounds[0];
  const live = jornada?.live ?? [];
  const upcoming = jornada?.upcoming ?? [];
  const postponed = jornada?.postponed ?? [];

  const showGuide = live.length > 0 || upcoming.length > 0 || postponed.length > 0;

  return (
    <section id="liguilla" data-testid="home-liguilla" className="border-b border-line">
      <div className="hl-board">
        <div className="hl-board-inner">
          <header className="hl-board-head">
            <div className="hl-board-top">
              <p className="hl-board-kicker">AF://LIGUILLA · APERTURA 2026</p>
              <Link href="/liguilla" className="hl-board-cuadro" data-testid="home-liguilla-cta">
                Cuadro completo →
              </Link>
            </div>
            <h2 className="hl-board-title" data-testid="home-liguilla-title">
              {board.champion ? 'Campeón' : round?.label ?? 'Liguilla'}
            </h2>
            <p className="hl-board-lead">{leadLine(board)}</p>
          </header>

          {round && round.series.length ? (
            <div className="hl-series" data-testid="home-liguilla-series">
              {round.series.map((s) => (
                <SeriesCard key={s.key} series={s} tz={tz} variant="home" />
              ))}
            </div>
          ) : null}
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
    </section>
  );
}
