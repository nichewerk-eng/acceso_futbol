'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { BroadcastChannels } from '@/components/brand/BroadcastChannels';
import { ClubLogo } from '@/components/brand/ClubLogo';
import { KalshiMatchOddsLine } from '@/components/kalshi/KalshiMatchOdds';
import { useGamesOfDay } from '@/lib/client/useGamesOfDay';
import { useJornadaOverview } from '@/lib/client/useJornadaOverview';
import { useLigaMxRecords } from '@/lib/client/useLigaMxRecords';
import { useDeviceTimeZone } from '@/lib/client/useDeviceTimeZone';
import { HeroTablero } from './HeroTablero';
import { competitionBandTag, leaguePath, mexicoDayKey, shiftDayKey } from '@/lib/radio/phases';
import type { Story } from '@/lib/news/types';
import type { DayGame } from '@/lib/sports';
import { kickHold, kickHoldLabel } from '@/lib/sports/localizeEs';
import { seriesForFixture, type LiguillaBoard } from '@/lib/sports/liguilla';
import { formatKickoffTime } from '@/lib/localTime';

function showDondeVer(g: Pick<DayGame, 'state' | 'dondeVer'>) {
  if (g.state === 'post') return false;
  const d = g.dondeVer;
  if (!d) return false;
  return Boolean(
    d.mxChannels?.length || d.usChannels?.length || d.mx || d.us
  );
}

type Props = {
  leadStory: Story | null;
  /** Set while the home runs in Liguilla mode: seeds and global score replace W-D-L. */
  liguilla?: LiguillaBoard | null;
};

function kickLabel(iso: string, tz: string) {
  return formatKickoffTime(iso, tz);
}

function formatSlateDate(dayKey: string) {
  try {
    const [y, m, d] = dayKey.split('-').map(Number);
    return new Date(y!, m! - 1, d!).toLocaleDateString('es-MX', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return dayKey;
  }
}

/** Hoy / Mañana / weekday — never imply today when the slate rolled forward. */
function slateHeadline(dayKey: string | undefined, upcoming: boolean, todayKey: string) {
  if (!dayKey) return upcoming ? 'Próxima cartelera' : 'Hoy';
  const dated = formatSlateDate(dayKey);
  if (dayKey === todayKey) return `Hoy · ${dated}`;
  if (dayKey === shiftDayKey(todayKey, 1)) return `Mañana · ${dated}`;
  return dated;
}

function bandMeta(
  g: DayGame,
  tz: string,
  upcoming: boolean,
  dayKey: string | undefined,
  todayKey: string
) {
  if (g.state === 'in') {
    const clock = (g.clock || '').trim();
    const isHt = clock === 'HT' || /descanso|half\s*time/i.test(g.statusLabel || '');
    const stamp = isHt
      ? 'HT'
      : clock === 'PEN' || /penal/i.test(g.statusLabel || '')
        ? 'PEN'
        : clock
          ? clock
          : 'LIVE';
    return {
      kind: 'live' as const,
      stamp,
      stageStamp: stamp,
      center: `${g.home.score ?? 0}–${g.away.score ?? 0}`,
    };
  }
  if (g.state === 'post') {
    return {
      kind: 'ft' as const,
      stamp: 'FT',
      stageStamp: 'FT',
      center: `${g.home.score ?? 0}–${g.away.score ?? 0}`,
    };
  }

  const hold = kickHoldLabel(kickHold(g.statusLabel));
  if (hold) {
    return {
      kind: 'pre' as const,
      stamp: hold,
      stageStamp: hold,
      center: 'VS',
    };
  }

  const time = kickLabel(g.date, tz);
  let stamp = time;
  if (upcoming && dayKey) {
    // Stage uses a MAÑANA/PRÓXIMO kicker; wall rows need the day on the stamp.
    if (dayKey === shiftDayKey(todayKey, 1)) {
      stamp = time ? `Mañana · ${time}` : 'Mañana';
    } else if (dayKey !== todayKey) {
      try {
        const [y, m, d] = dayKey.split('-').map(Number);
        const short = new Date(y!, m! - 1, d!).toLocaleDateString('es-MX', {
          weekday: 'short',
          day: 'numeric',
        });
        stamp = time ? `${short} · ${time}` : short;
      } catch {
        stamp = time;
      }
    }
  }

  return {
    kind: 'pre' as const,
    stamp,
    /** Time-only for featured stage (day lives in the MAÑANA/PRÓXIMO kicker). */
    stageStamp: time || stamp,
    center: 'VS',
  };
}

export function PulseHero({ leadStory, liguilla = null }: Props) {
  const { payload, loading } = useGamesOfDay();
  const { payload: jornada } = useJornadaOverview();
  const { recordFor } = useLigaMxRecords();
  const userTz = useDeviceTimeZone();

  const seriesOf = (g: DayGame) =>
    liguilla && g.league === 'liga-mx' ? seriesForFixture(liguilla, g.id) : null;
  const sideNote = (g: DayGame, abbr: string) => {
    if (g.league !== 'liga-mx') return null;
    if (seriesOf(g)) {
      const seed = liguilla?.seeds.find((s) => s.abbr === abbr);
      return seed ? { text: `${seed.seed}º general`, title: 'Lugar en la tabla general' } : null;
    }
    const record = recordFor(abbr);
    return record ? { text: record, title: 'Ganados-Empatados-Perdidos' } : null;
  };
  /** Global from this leg's home/away order, e.g. "Global 0–2". */
  const globalShort = (g: DayGame) => {
    const s = seriesOf(g);
    if (!s?.aggregate) return null;
    const homeIsHigh = s.high.abbr === g.home.abbreviation;
    const h = homeIsHigh ? s.aggregate.high : s.aggregate.low;
    const a = homeIsHigh ? s.aggregate.low : s.aggregate.high;
    return `Global ${h}–${a}`;
  };

  const games = useMemo(() => {
    const list = payload?.games ?? [];
    return [...list].sort((a, b) => {
      const live = (g: DayGame) => (g.state === 'in' || g.phase === 'live' ? 0 : 1);
      const la = live(a);
      const lb = live(b);
      if (la !== lb) return la - lb;
      if (a.state === 'post' && b.state === 'pre') return -1;
      if (b.state === 'post' && a.state === 'pre') return 1;
      return +new Date(a.date) - +new Date(b.date);
    });
  }, [payload]);

  const played = jornada?.played ?? [];
  const paperGames = played.length > 0 ? games.filter((g) => g.state !== 'post') : games;
  const liveCount = paperGames.filter((g) => g.state === 'in').length;
  const stage = paperGames.find((g) => g.state === 'in') ?? paperGames[0] ?? null;
  const stageTag = stage ? competitionBandTag(stage.league, stage.jornada, stage.leg) : null;
  const upcoming = Boolean(payload?.upcoming);
  const todayKey = mexicoDayKey();
  const slateKey = payload?.dayKey;
  const headline = slateHeadline(slateKey, upcoming, todayKey);
  const stageMeta = stage ? bandMeta(stage, userTz, upcoming, slateKey, todayKey) : null;
  const stageSeries = stage ? seriesOf(stage) : null;

  return (
    <section
      id="pulso"
      data-testid="section-hero"
      className="hero-theater border-b border-line"
      aria-label="Acceso Futbol · Marcadores"
    >
      {played.length > 0 ? (
        <HeroTablero played={played} jornadaNum={jornada?.number} />
      ) : null}

      <div className="hero-hoy">
        <div
          className="pointer-events-none absolute inset-0 af-grain opacity-25"
          data-testid="hero-backdrop"
        />

        <div className="relative mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-6">
        {paperGames.length > 0 || (loading && !payload) || played.length === 0 ? (
          <p className="hero-ident af-tele mb-5 text-muted" data-testid="hero-support">
            {loading && !payload
              ? 'Sincronizando jornada…'
              : upcoming && paperGames.length > 0
                ? `${headline} · ${paperGames.length} partido${paperGames.length === 1 ? '' : 's'} · no hay cartelera hoy`
                : paperGames.length > 0
                  ? `${headline} · ${paperGames.length} partido${paperGames.length === 1 ? '' : 's'}${liveCount ? ` · ${liveCount} en vivo` : ''}`
                  : `${headline} · sin partidos en cartelera`}
          </p>
        ) : null}

        {/* Stage: one dominant live/featured match */}
        {stage && stageMeta && (
          <Link
            href={`/partido/${leaguePath(stage.league)}/${stage.id}`}
            data-testid="hero-stage"
            className={[
              'hero-stage group mb-1 block outline-none focus-visible:ring-2 focus-visible:ring-signal',
              stage.state === 'in' ? 'hero-stage-live' : '',
            ].join(' ')}
          >
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <span className="af-tele flex items-center gap-2 text-foreground">
                {stage.state === 'in' && <span className="hoy-live-dot" aria-hidden />}
                {upcoming && stage.state === 'pre' ? (
                  <span className="text-signal">
                    {slateKey === shiftDayKey(todayKey, 1) ? 'MAÑANA' : 'PRÓXIMO'}
                    {' · '}
                  </span>
                ) : null}
                {stageMeta.kind === 'pre' ? stageMeta.stageStamp : stageMeta.stamp}
              </span>
              {stageTag ? (
                <span className="af-tele hidden text-signal sm:inline">{stageTag}</span>
              ) : null}
            </div>

            <div className="hero-stage-grid">
              <div className="hero-stage-side hero-stage-home">
                <div className="hero-stage-pair">
                  <div className="hero-stage-crest-col">
                    <ClubLogo
                      abbr={stage.home.abbreviation}
                      clubId={stage.home.id}
                      name={stage.home.name}
                      logoUrl={stage.home.logo}
                      size="lg"
                      className="hero-stage-crest"
                    />
                    <p className="hero-stage-name">{stage.home.name}</p>
                    {sideNote(stage, stage.home.abbreviation) ? (
                      <p
                        className="hero-record hero-stage-record-crest"
                        title={sideNote(stage, stage.home.abbreviation)?.title}
                      >
                        {sideNote(stage, stage.home.abbreviation)?.text}
                      </p>
                    ) : null}
                  </div>
                  <div className="hero-stage-mark">
                    <p className="hero-stage-abbr group-hover:text-signal">
                      {stage.home.abbreviation}
                    </p>
                    {sideNote(stage, stage.home.abbreviation) ? (
                      <p
                        className="hero-record hero-stage-record-abbr"
                        title={sideNote(stage, stage.home.abbreviation)?.title}
                      >
                        {sideNote(stage, stage.home.abbreviation)?.text}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="hero-stage-score" data-testid="hero-stage-score">
                {stageMeta.center}
              </div>
              <div className="hero-stage-side hero-stage-away">
                <div className="hero-stage-pair">
                  <div className="hero-stage-crest-col">
                    <ClubLogo
                      abbr={stage.away.abbreviation}
                      clubId={stage.away.id}
                      name={stage.away.name}
                      logoUrl={stage.away.logo}
                      size="lg"
                      className="hero-stage-crest"
                    />
                    <p className="hero-stage-name">{stage.away.name}</p>
                    {sideNote(stage, stage.away.abbreviation) ? (
                      <p
                        className="hero-record hero-stage-record-crest"
                        title={sideNote(stage, stage.away.abbreviation)?.title}
                      >
                        {sideNote(stage, stage.away.abbreviation)?.text}
                      </p>
                    ) : null}
                  </div>
                  <div className="hero-stage-mark">
                    <p className="hero-stage-abbr group-hover:text-signal">
                      {stage.away.abbreviation}
                    </p>
                    {sideNote(stage, stage.away.abbreviation) ? (
                      <p
                        className="hero-record hero-stage-record-abbr"
                        title={sideNote(stage, stage.away.abbreviation)?.title}
                      >
                        {sideNote(stage, stage.away.abbreviation)?.text}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            {stageSeries ? (
              <p className="hero-series mt-4 text-center" data-testid="hero-stage-series">
                {stageSeries.verdict}
              </p>
            ) : null}

            <div className="hero-stage-foot mt-4">
              <p className="af-tele text-muted">
                {stage.state === 'in'
                  ? 'Toca para crónica'
                  : stage.state === 'post'
                    ? 'Final · abre recap'
                    : upcoming
                      ? 'Próximo en cartelera · ficha'
                      : 'Próximo · ficha'}
              </p>
              {showDondeVer(stage) ? (
                <BroadcastChannels
                  className="hero-stage-tv tv-inline-desk"
                  mx={stage.dondeVer?.mxChannels}
                  us={stage.dondeVer?.usChannels}
                  mxLabel={stage.dondeVer?.mx}
                  usLabel={stage.dondeVer?.us}
                  compact
                  inline
                />
              ) : null}
            </div>
            {stage.league === 'liga-mx' && stage.state !== 'post' ? (
              <KalshiMatchOddsLine
                date={stage.date}
                homeAbbr={stage.home.abbreviation}
                awayAbbr={stage.away.abbreviation}
                className="hero-stage-kalshi mt-3"
              />
            ) : null}
          </Link>
        )}

        {!loading && paperGames.length === 0 && played.length === 0 && (
          <div
            className="border border-line bg-bg-2 px-5 py-10 text-center"
            data-testid="hero-empty"
          >
            <p className="font-display text-2xl font-bold uppercase tracking-wide">
              Cancha en silencio
            </p>
            <p className="af-tele mt-3 text-muted">
              Sin partidos próximos en Liga MX o El Tri.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/club/el-tri" className="af-cta inline-flex" data-testid="hero-cta-el-tri">
                Calendario El Tri
              </Link>
              <a href="#noticias" className="af-cta af-cta-ghost inline-flex" data-testid="hero-cta-cable">
                Ver noticias
              </a>
            </div>
          </div>
        )}

        {/* Score wall — every game today / upcoming slate */}
        {paperGames.length > 1 && (
          <div className="hero-wall mt-1" data-testid="hero-score-wall">
            {paperGames
              .filter((g) => g.id !== stage?.id)
              .map((g) => {
                const meta = bandMeta(g, userTz, upcoming, slateKey, todayKey);
                const href = `/partido/${leaguePath(g.league)}/${g.id}`;
                const global = globalShort(g);
                const compTag = [competitionBandTag(g.league, g.jornada, g.leg), global]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <Link
                    key={`${g.league}-${g.id}`}
                    href={href}
                    data-testid={`hero-band-${g.id}`}
                    className={[
                      'hero-band',
                      meta.kind === 'live' ? 'hero-band-live' : '',
                      meta.kind === 'ft' ? 'hero-band-ft' : '',
                    ].join(' ')}
                  >
                    {meta.kind !== 'ft' ? (
                      <span className="af-tele hero-band-stamp">
                        {meta.kind === 'live' && <span className="hoy-live-dot mr-2" aria-hidden />}
                        {meta.stamp}
                      </span>
                    ) : null}
                    <span className="hero-band-home">
                      <span className="hero-band-club">
                        <span className="hero-band-crest">
                          <ClubLogo
                            abbr={g.home.abbreviation}
                            clubId={g.home.id}
                            name={g.home.name}
                            logoUrl={g.home.logo}
                            size="sm"
                          />
                          {sideNote(g, g.home.abbreviation) ? (
                            <span className="hero-record" title={sideNote(g, g.home.abbreviation)?.title}>
                              {sideNote(g, g.home.abbreviation)?.text}
                            </span>
                          ) : null}
                        </span>
                        <span className="hero-band-abbr">{g.home.abbreviation}</span>
                      </span>
                    </span>
                    <span
                      className={[
                        'hero-band-center',
                        meta.kind === 'pre' ? 'hero-band-center-vs' : 'hero-band-center-score',
                      ].join(' ')}
                      data-testid={`hero-band-score-${g.id}`}
                    >
                      {meta.kind === 'ft' ? (
                        <span className="hero-band-center-ft">
                          <span className="lc-match-score-n">{g.home.score ?? 0}</span>
                          <span className="lc-match-ft">-FT-</span>
                          <span className="lc-match-score-n">{g.away.score ?? 0}</span>
                        </span>
                      ) : (
                        <span className="hero-band-center-mark">{meta.center}</span>
                      )}
                      {compTag ? (
                        <span className="af-tele hero-band-center-tag hidden text-signal sm:block">
                          {compTag}
                        </span>
                      ) : null}
                    </span>
                    <span className="hero-band-away">
                      <span className="hero-band-club is-away">
                        <span className="hero-band-abbr">{g.away.abbreviation}</span>
                        <span className="hero-band-crest">
                          <ClubLogo
                            abbr={g.away.abbreviation}
                            clubId={g.away.id}
                            name={g.away.name}
                            logoUrl={g.away.logo}
                            size="sm"
                          />
                          {sideNote(g, g.away.abbreviation) ? (
                            <span className="hero-record" title={sideNote(g, g.away.abbreviation)?.title}>
                              {sideNote(g, g.away.abbreviation)?.text}
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </span>
                    {showDondeVer(g) ? (
                      <span className="hero-band-tv">
                        <BroadcastChannels
                          className="tv-inline-desk"
                          mx={g.dondeVer?.mxChannels}
                          us={g.dondeVer?.usChannels}
                          mxLabel={g.dondeVer?.mx}
                          usLabel={g.dondeVer?.us}
                          compact
                          inline
                        />
                      </span>
                    ) : null}
                    {g.league === 'liga-mx' && g.state !== 'post' ? (
                      <span className="hero-band-kalshi">
                        <KalshiMatchOddsLine
                          date={g.date}
                          homeAbbr={g.home.abbreviation}
                          awayAbbr={g.away.abbreviation}
                          compact
                        />
                      </span>
                    ) : null}
                  </Link>
                );
              })}
          </div>
        )}

        {/* News as ticker under the cancha — not a second story column */}
        {leadStory && (
          <div
            className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-2 border-t border-line py-4"
            data-testid="hero-cable-quote"
          >
            <p className="af-tele shrink-0 text-signal">News</p>
            <a
              href={leadStory.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 flex-1 font-display text-sm font-semibold uppercase tracking-wide text-foreground transition hover:text-signal sm:text-base"
              data-testid="hero-cable-title"
            >
              {leadStory.title}
            </a>
            <a
              href="#noticias"
              className="af-tele shrink-0 text-muted hover:text-foreground"
              data-testid="hero-cable-more"
            >
              Más →
            </a>
          </div>
        )}
      </div>
      </div>
    </section>
  );
}
