import type { Metadata } from 'next';
import './globals.css';
import { SiteControl } from './site-control';
import '@fontsource/nunito/500.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import 'katex/dist/katex.min.css';
export const metadata: Metadata = { title: 'Cap Révisions · Centre d’examens', description: 'Espace de révision interactif pour les étudiants de l’EST de Safi.' };
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}<SiteControl /></body></html>;
}
