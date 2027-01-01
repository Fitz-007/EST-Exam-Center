import { Owl } from '../owl';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="setup-page">
      <div className="instruction-card setup-card" style={{ maxWidth: 440 }}>
        <Owl className="instruction-owl" />
        <span className="eyebrow">CAP REVISIONS · EST DE SAFI</span>
        {children}
      </div>
    </main>
  );
}
