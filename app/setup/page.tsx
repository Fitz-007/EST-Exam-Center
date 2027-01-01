import { isConfigured } from '@/lib/supabase/config';
import { redirect } from 'next/navigation';
import { Owl, Icon } from '../owl';

export default function SetupPage() {
  if (isConfigured()) redirect('/');

  return (
    <main className="setup-page">
      <div className="instruction-card setup-card" style={{ maxWidth: 560 }}>
        <Owl className="instruction-owl" />
        <span className="eyebrow">CONFIGURATION REQUISE</span>
        <h1>Centre d'examens EST Safi</h1>
        <p style={{ color: 'var(--muted)', marginTop: 8 }}>
          L'application n'est pas encore configurée. Ajoute tes clés d'API pour commencer.
        </p>

        <div className="panel" style={{ marginTop: 20, textAlign: 'left' }}>
          <h3><Icon name="book" size={18} /> Variables d'environnement requises</h3>
          <ul style={{ fontSize: 14, lineHeight: 1.8, marginTop: 8, paddingLeft: 20 }}>
            <li><code>NEXT_PUBLIC_SUPABASE_URL</code> — URL de ton projet Supabase</li>
            <li><code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> — Clé publique (anon)</li>
            <li><code>SUPABASE_SERVICE_ROLE_KEY</code> — Clé serveur (secret)</li>
            <li><code>RESEND_API_KEY</code> — Clé API Resend</li>
            <li><code>NEXT_PUBLIC_APP_URL</code> — URL de l'application</li>
            <li><code>ADMIN_EMAILS</code> — Emails administrateurs</li>
          </ul>
        </div>

        <div className="panel" style={{ marginTop: 12, textAlign: 'left' }}>
          <h3><Icon name="chart" size={18} /> Étapes</h3>
          <ol style={{ fontSize: 14, lineHeight: 1.8, marginTop: 8, paddingLeft: 20 }}>
            <li>Copie <code>.env.example</code> en <code>.env.local</code></li>
            <li>Remplis les variables avec tes clés</li>
            <li>Exécute les migrations Supabase</li>
            <li>Redémarre le serveur de développement</li>
          </ol>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>
            Consulte <strong>SETUP.md</strong> pour le guide complet.
          </p>
        </div>
      </div>
    </main>
  );
}
