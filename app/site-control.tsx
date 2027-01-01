'use client';

import { useEffect, useRef, useState } from 'react';

type Signal = { fired: boolean; id?: string; message?: string; seconds?: number; remaining?: number; build?: string };

// Identifiant du build chargé par cette page (inliné à la compilation).
const OWN_BUILD = process.env.NEXT_PUBLIC_BUILD_ID || '';
// Compte à rebours par défaut quand une nouvelle version est détectée automatiquement.
const AUTO_RELOAD_SECONDS = 20;

// Interroge /api/site-control régulièrement. Quand un administrateur déclenche un rechargement
// (via la page « Rechargement live »), chaque étudiant connecté voit ce message + un compte à
// rebours, puis sa page se recharge. Le sondage garantit la réception sans socket temps réel.
export function SiteControl() {
  const [active, setActive] = useState<{ message: string; left: number } | null>(null);
  const baseline = useRef<string | null>(null);
  const started = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Ne pas interrompre l'administrateur qui déclenche le rechargement depuis le panneau admin.
    if (window.location.pathname.startsWith('/admin')) return;
    let cancelled = false;

    const trigger = (message: string, left: number) => {
      if (started.current) return;
      started.current = true;
      if (left <= 0) { window.location.reload(); return; }
      setActive({ message, left });
      timer.current = setInterval(() => {
        setActive(prev => {
          if (!prev) return prev;
          const n = prev.left - 1;
          if (n <= 0) {
            if (timer.current) clearInterval(timer.current);
            window.location.reload();
            return { ...prev, left: 0 };
          }
          return { ...prev, left: n };
        });
      }, 1000);
    };

    const check = async (first: boolean) => {
      try {
        const res = await fetch('/api/site-control', { cache: 'no-store' });
        if (!res.ok || cancelled) return;
        const sig: Signal = await res.json();
        // Nouvelle version déployée : le build en ligne diffère de celui chargé par la page → rechargement auto.
        if (sig.build && OWN_BUILD && sig.build !== OWN_BUILD) {
          trigger('Une nouvelle version du site est disponible.', AUTO_RELOAD_SECONDS);
          return;
        }
        if (!sig.fired || !sig.id) return;
        // Au premier passage, on mémorise le dernier signal sans déclencher (la page vient de charger).
        if (first || baseline.current === null) { baseline.current = sig.id; return; }
        if (sig.id !== baseline.current) {
          baseline.current = sig.id;
          trigger(sig.message || 'Le site a été mis à jour.', Math.max(0, Math.round(sig.remaining ?? sig.seconds ?? 20)));
        }
      } catch { /* réseau indisponible : nouvelle tentative au prochain tour */ }
    };

    check(true);
    const poll = setInterval(() => check(false), 10000);
    const onVisible = () => { if (document.visibilityState === 'visible') check(false); };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      clearInterval(poll);
      if (timer.current) clearInterval(timer.current);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!active) return null;

  return (
    <div className="reload-overlay" role="alertdialog" aria-modal="true" aria-live="assertive" aria-label="Mise à jour du site">
      <div className="reload-card">
        <div className="reload-ring" aria-hidden="true"><span>{active.left}</span></div>
        <h2>Mise à jour du site</h2>
        <p className="reload-message">{active.message}</p>
        <p className="reload-sub">Rechargement automatique dans {active.left} seconde{active.left > 1 ? 's' : ''}…</p>
        <button className="primary wide" onClick={() => window.location.reload()}>Recharger maintenant</button>
      </div>
    </div>
  );
}
