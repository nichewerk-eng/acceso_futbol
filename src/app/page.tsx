import type { Metadata } from 'next';
import Link from 'next/link';
import { PulseHome } from '@/components/living-room/PulseHome';
import { JsonLd } from '@/components/seo/JsonLd';
import { LocalKickoff } from '@/components/time/LocalKickoff';
import { LIGA_MX_CLUBS } from '@/config/clubs';
import { siteConfig } from '@/config/site';
import { fixtureChannelLabels } from '@/lib/dondeVerCopy';
import { kickHold, kickHoldLabel } from '@/lib/sports/localizeEs';
import {
  organizationJsonLd,
  sportsEventItemListJsonLd,
  websiteJsonLd,
} from '@/lib/seo';
import { liveStampLabel } from '@/lib/sports/liveStamp';
import { getJornadaOverview, type JornadaOverview } from '@/lib/sports/jornada';
import { liguillaHomeActive } from '@/lib/sports/liguilla';
import { getLiguillaBoard } from '@/lib/sports/liguillaBoard';
import type { Fixture } from '@/lib/sports/types';

// ISR: crawlable jornada board refreshes a couple times/min; live scores hydrate client-side.
export const revalidate = 30;

export const metadata: Metadata = {
  title: {
    absolute: 'Acceso Futbol | Quién juega, resultados y dónde ver Liga MX',
  },
  description:
    'Quién juega hoy, resultados en vivo, horarios y dónde ver cada partido de Liga MX en México y Estados Unidos.',
  alternates: { canonical: siteConfig.url },
  openGraph: {
    title: 'Acceso Futbol | Quién juega, resultados y dónde ver Liga MX',
    description:
      'Quién juega hoy, resultados en vivo, horarios y dónde ver cada partido de Liga MX en México y Estados Unidos.',
    url: siteConfig.url,
    type: 'website',
    siteName: siteConfig.name,
    locale: 'es_MX',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Acceso Futbol | Quién juega, resultados y dónde ver Liga MX',
    description:
      'Quién juega hoy, resultados en vivo, horarios y dónde ver cada partido de Liga MX en México y Estados Unidos.',
  },
};

function CrawlKick({ f }: { f: Fixture }) {
  const hold = kickHoldLabel(kickHold(f.statusLabel));
  const score =
    f.home.score != null && f.away.score != null
      ? `${f.home.score}-${f.away.score}`
      : 'vs';
  const { mx, us } = hold ? { mx: null, us: null } : fixtureChannelLabels(f);
  const tv = [mx ? `MX: ${mx}` : '', us ? `US: ${us}` : ''].filter(Boolean).join(' · ');
  return (
    <>
      {f.home.name} {score} {f.away.name} —{' '}
      {f.state === 'in' ? (
        liveStampLabel(f)
      ) : f.state === 'post' ? (
        'Final'
      ) : hold ? (
        `${hold} · por reprogramar`
      ) : (
        <LocalKickoff iso={f.date} variant="long" />
      )}
      {tv ? ` — ${tv}` : ''}
    </>
  );
}

/** Server-rendered, crawlable board of the active jornada. */
function HomeJornadaCrawl({ jornada }: { jornada: JornadaOverview }) {
  const all = [...jornada.live, ...jornada.played, ...jornada.upcoming, ...(jornada.postponed ?? [])];
  if (!all.length) return null;
  return (
    <section aria-label={`${jornada.label} — Liga MX`}>
      <h2>
        {jornada.label} — Liga MX · resultados, horarios y dónde ver
      </h2>
      <ul>
        {all.map((f) => (
          <li key={f.id}>
            <Link href={`/partido/liga-mx/${f.id}`}>
              <CrawlKick f={f} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function RootPage() {
  const [jornada, liguilla] = await Promise.all([
    getJornadaOverview().catch(() => null),
    getLiguillaBoard().catch(() => null),
  ]);
  const liguillaMode = liguillaHomeActive(liguilla);
  const fixtures = jornada
    ? [...jornada.live, ...jornada.played, ...jornada.upcoming, ...(jornada.postponed ?? [])]
    : [];

  return (
    <>
      <JsonLd
        data={[
          organizationJsonLd(),
          websiteJsonLd(),
          ...(fixtures.length
            ? [
                sportsEventItemListJsonLd(fixtures, {
                  name: `${jornada?.label ?? 'Jornada'} — Liga MX`,
                }),
              ]
            : []),
        ]}
      />
      {/* Crawlable SSR shell — PulseHome is client-hydrated for the live experience. */}
      <section className="sr-only" aria-label="Acceso Futbol">
        <h1>
          {liguillaMode
            ? 'Acceso Futbol — Liguilla Liga MX: resultados, marcador global y dónde ver'
            : 'Acceso Futbol — quién juega, resultados y dónde ver Liga MX'}
        </h1>
        <p>
          {liguillaMode
            ? 'Liguilla del Apertura 2026: series de ida y vuelta, marcador global en vivo, horarios y dónde ver cada partido en México y Estados Unidos.'
            : 'Quién juega hoy, quién va ganando, horarios y dónde ver cada partido de Liga MX en México y Estados Unidos.'}
        </p>
        <nav aria-label="Secciones principales">
          {liguillaMode ? <Link href="/liguilla">Liguilla Liga MX — cuadro, resultados y horarios</Link> : null}
          <Link href="/horarios">Horarios Liga MX — calendario Apertura 2026</Link>
          <Link href="/liga-mx">Liga MX — resultados, jornada y tabla</Link>
          <Link href="/club">Clubes Liga MX — salas</Link>
          <Link href="/liga-mx-femenil">Liga MX Femenil</Link>
          <Link href="/donde-ver">Dónde ver la Liga MX hoy</Link>
          <Link href="/quiniela">Quiniela Liga MX</Link>
          <Link href="/club/el-tri">El Tri — calendario y amistosos</Link>
          {liguillaMode ? null : <Link href="/once">Once de la jornada</Link>}
          <Link href="/tabla">Tabla de posiciones Liga MX</Link>
          <Link href="/toma">Toma — el show del día</Link>
          <Link href="/nosotros">Quiénes somos</Link>
          <Link href="/contacto">Contacto</Link>
        </nav>
        <nav aria-label="Clubes Liga MX">
          <ul>
            {LIGA_MX_CLUBS.map((club) => (
              <li key={club.id}>
                <Link href={`/club/${club.id}`}>{club.name}</Link>
                {' — '}
                <Link href={`/donde-ver/${club.id}`}>Dónde ver {club.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
        {jornada ? <HomeJornadaCrawl jornada={jornada} /> : null}
      </section>
      <PulseHome initialLiguilla={liguilla} />
    </>
  );
}
