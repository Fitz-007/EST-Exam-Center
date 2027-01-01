'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type Signal = { message?: string; seconds?: number; at?: number };

// Écoute les diffusions « rechargement forcé » envoyées par un administrateur (Supabase Realtime).
// Montée dans le layout racine : tous les étudiants connectés la reçoivent, quelle que soit la page.
export function SiteControl() {
  const [active, setActive] = useState<{ message: string; left: number } | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastAt = useRef(0);

  useEffect(() => {
    // Ne pas interrompre l'administrateur qui déclenche la diffusion depuis le panneau admin.
    if (window.location.pathname.startsWith('/admin')) return;

    const supabase = createClient();
    const channel = supabase.channel('site-control');
    channel
      .on('broadcast', { event: 'force-reload' }, (payload: { payload: Signal }) => {
        const sig = payload.payload ?? {};
        if (sig.at && sig.at === lastAt.current) return; // évite un double déclenchement
        lastAt.current = sig.at ?? Date.now();
        const total = Math.min(120, Math.max(1, Math.round(sig.seconds ?? 20) || 20));
        setActive({ message: sig.message || 'Le site a été mis à jour.', left: total });
        if (timer.current) clearInterval(timer.current);
        timer.current = setInterval(() => {
          setActive(prev => {
            if (!prev) return prev;
            const left = prev.left - 1;
            if (left <= 0) {
              if (timer.current) clearInterval(timer.current);
              window.location.reload();
              return { ...prev, left: 0 };
            }
            return { ...prev, left };
          });
        }, 1000);
      })
      .subscribe();

    return () => {
      if (timer.current) clearInterval(timer.current);
      supabase.removeChannel(channel);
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
