'use client';

import Link from 'next/link';
import { ClubLogo } from '@/components/brand/ClubLogo';
import { DondeVerGuide } from '@/components/living-room/DondeVerGuide';
import { ligaMxClubIdFromAbbr } from '@/config/ligaMxLogos';
import { useDeviceTimeZone } from '@/lib/client/useDeviceTimeZone';
import { useJornadaOverview } from '@/lib/client/useJornadaOverview';
import {
  projectNextRound,
  type LiguillaBoard,
  type LiguillaSide,
} from '@/lib/sports/liguilla';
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

function Club({ side }: { side: LiguillaSide }) {
  const slug = ligaMxClubIdFromAbbr(side.abbr);
  return (
    <span className="hl-proj-club">
      <ClubLogo abbr={side.abbr ?? undefined} clubId={slug} name={side.name} size="md" />
      <span className="hl-proj-abbr">{side.abbr}</span>
      {side.seed ? <span className="hl-proj-seed">{side.seed}º</span> : null}
    </span>
  );
}

/** "Si terminara hoy": the next round as the current globals would leave it. */
function Projection({ board }: { board: LiguillaBoard }) {
  const p = projectNextRound(board);
  if (!p) return null;
  const sealed = board.rounds.find((r) => r.round === board.current)?.state === 'done';
  if (sealed) return null;
  return (
    <div data-testid="home-liguilla-projection">
      <div className="mb-4">
        <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
          Si terminara hoy · {p.label}
        </h3>
        <p className="mt-1 max-w-xl text-sm leading-6 text-muted">
          Así quedarían los cruces con el marcador global de este momento. El mejor de la tabla
          enfrenta al peor que siga vivo.
        </p>
      </div>
      <div className="hl-proj">
        {p.pairs.map(([a, b], i) => (
          <div key={`${a.abbr}-${b.abbr}`} className="hl-proj-pair">
            <p className="hl-proj-tag">
              {p.round === 'final' ? 'Final' : `Semifinal ${i + 1}`}
            </p>
            <div className="hl-proj-row">
              <Club side={a} />
              <span className="hl-proj-vs">vs</span>
              <Club side={b} />
            </div>
          </div>
        ))}
        <div className="hl-proj-out">
          <p className="hl-proj-tag">Se quedarían fuera</p>
          <div className="hl-proj-out-list">
            {p.out.map((s) => (
              <span key={s.abbr} className="hl-proj-out-club">
                <ClubLogo
                  abbr={s.abbr ?? undefined}
                  clubId={ligaMxClubIdFromAbbr(s.abbr)}
                  name={s.name}
                  size="sm"
                />
                {s.abbr}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Home block for the Liguilla: replaces the jornada board while the playoff runs. */
export function HomeLiguilla({ board }: { board: LiguillaBoard }) {
  const tz = useDeviceTimeZone();
  const { payload: jornada } = useJornadaOverview();
  const round = board.rounds.find((r) => r.round === board.current) ?? board.rounds[0];
  const live = jornada?.live ?? [];
  const upcoming = jornada?.upcoming ?? [];
  const postponed = jornada?.postponed ?? [];

  return (
    <section
      id="liguilla"
      data-testid="home-liguilla"
      className="border-b border-line bg-bg-1 px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="mx-auto max-w-6xl">
        <header className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="af-tele text-foreground">
              <span className="text-signal">AF</span>://LIGUILLA · APERTURA 2026
            </p>
            <h2 className="hl-title" data-testid="home-liguilla-title">
              {board.champion ? 'Campeón' : round?.label ?? 'Liguilla'}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">{leadLine(board)}</p>
          </div>
          <Link href="/liguilla" className="af-cta !py-2 justify-self-start" data-testid="home-liguilla-cta">
            Cuadro completo
          </Link>
        </header>

        {round && round.series.length ? (
          <div className="hl-series" data-testid="home-liguilla-series">
            {round.series.map((s) => (
              <SeriesCard key={s.key} series={s} tz={tz} />
            ))}
          </div>
        ) : null}

        <div className="mt-12 space-y-12">
          <Projection board={board} />
          {live.length > 0 || upcoming.length > 0 || postponed.length > 0 ? (
            <DondeVerGuide
              jornadaNum={jornada?.number}
              live={live}
              upcoming={upcoming}
              postponed={postponed}
              tz={tz}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
