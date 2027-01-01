export function Visual({ tag }: { tag?: string }) {
  if (tag === 'bits') return <div className="octet" aria-label="Octet 10110010, positions 1 à 8">
    {[...'10110010'].map((b, i) => <span key={i} className={b === '1' ? 'one' : ''}><b>{b}</b><small>{i + 1}</small></span>)}
  </div>;
  if (tag === 'urns') return <table className="urn-table" aria-label="Composition des trois urnes">
    <thead><tr><th>Urne</th><th>Bleues</th><th>Rouges</th></tr></thead>
    <tbody>{[['U', 6, 4], ['V', 3, 7], ['W', 4, 6]].map(([u, b, r]) => <tr key={u}><th scope="row">{u}</th><td>{b}</td><td>{r}</td></tr>)}</tbody>
  </table>;
  return null;
}
