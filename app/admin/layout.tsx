import { createClient } from '@/lib/supabase/server';
import { isAdmin } from '@/lib/supabase/config';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Icon } from '../owl';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');
  if (!(await isAdmin(user.email))) redirect('/');

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/admin" className="brand" style={{ textDecoration: 'none' }}>
          <span className="brand-mark" style={{ background: '#ffe2ef' }}>
            <Icon name="crown" size={28} />
          </span>
          <span>Administration<small>EST DE SAFI</small></span>
        </Link>
        <div className="side-label">PANNEAU ADMIN</div>
        <nav className="side-nav">
          <Link href="/admin"><button><Icon name="chart" /> Tableau de bord</button></Link>
          <Link href="/admin/students"><button><Icon name="user" /> Étudiants</button></Link>
          <Link href="/admin/modules"><button><Icon name="book" /> Modules</button></Link>
          <Link href="/admin/exams"><button><Icon name="award" /> Examens</button></Link>
          <Link href="/admin/broadcast"><button><Icon name="bolt" /> Diffusion email</button></Link>
          <Link href="/admin/reload"><button><Icon name="restart" /> Rechargement live</button></Link>
          <Link href="/admin/audit"><button><Icon name="flag" /> Journal d'audit</button></Link>
          <Link href="/"><button><Icon name="arrow" /> Retour au centre</button></Link>
        </nav>
        <div className="side-bottom">
          <span className="avatar" style={{ background: '#ffe2ef', color: '#aa4277' }}>A</span>
          <div><strong>Admin</strong><small>{user.email}</small></div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div><strong>Administration</strong></div>
          <div className="top-actions">
            <Link href="/" className="secondary small" style={{ textDecoration: 'none' }}>Retour au centre</Link>
          </div>
        </header>
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
