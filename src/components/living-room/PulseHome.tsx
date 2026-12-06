'use client';

import { useEffect, useState } from 'react';
import type { Story } from '@/lib/news/types';
import { useGamesOfDay } from '@/lib/client/useGamesOfDay';
import { useLiguillaBoard } from '@/lib/client/useLiguillaBoard';
import { liguillaHomeActive } from '@/lib/sports/liguilla';
import type { LiguillaPayload } from '@/lib/sports/liguillaBoard';
import { ClubsNav } from '@/components/club/ClubsNav';
import { HomeLiguilla } from '@/components/liguilla/HomeLiguilla';
import { SiteFooter } from '@/components/home/SiteFooter';
import { EngagementDock } from './EngagementDock';
import { JornadaRecap } from './JornadaRecap';
import { PulseHero } from './PulseHero';
import { PulseNav } from './PulseNav';
import { ShowStrip } from './ShowStrip';
import { StoriesRail } from './StoriesRail';

export function PulseHome({ initialLiguilla = null }: { initialLiguilla?: LiguillaPayload | null }) {
  const [leadStory, setLeadStory] = useState<Story | null>(null);
  const { payload } = useGamesOfDay();
  const source = payload?.source;
  const liguilla = useLiguillaBoard(initialLiguilla);
  const liguillaMode = liguillaHomeActive(liguilla);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/stories')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { stories?: Story[] } | null) => {
        if (!cancelled) {
          const list = d?.stories ?? [];
          setLeadStory(
            list.find((s) => s.sourceId === 'espn' && s.image) ??
              list.find((s) => s.sourceId === 'espn') ??
              null
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div
      data-testid="page-pulse-home"
      className="flex min-h-screen flex-col bg-bg-1 pb-16 text-foreground"
    >
      <PulseNav />
      <main className="flex-1" data-testid="pulse-main">
        <PulseHero leadStory={leadStory} liguilla={liguillaMode ? liguilla : null} />
        {liguillaMode && liguilla ? (
          <HomeLiguilla board={liguilla} />
        ) : (
          <>
            <div className="border-b border-line px-4 py-10 sm:px-6">
              <div className="mx-auto max-w-6xl">
                <ClubsNav />
              </div>
            </div>
            {/* Cabina / Acceso Radio — hidden until scripts are ready */}
            <JornadaRecap />
          </>
        )}
        <StoriesRail />
        <ShowStrip />
        {source && (
          <p
            data-testid="pulse-data-footer"
            className="border-t border-line px-4 py-5 text-center font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-muted/60"
          >
            AF://DATA ·{' '}
            {source === 'sportmonks'
              ? 'Sportmonks'
              : source === 'espn'
                ? 'ESPN'
                : source === 'mixed'
                  ? 'Sportmonks + Selección'
                  : 'calendario'}
            {' · '}
            NEWS · Mediotiempo / TUDN / ESPN / Marca
          </p>
        )}
      </main>
      <SiteFooter />
      <EngagementDock />
    </div>
  );
}
