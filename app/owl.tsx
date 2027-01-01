export function Owl({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 180 180" role="img" aria-label="Hibou vert, mascotte de Cap Révisions">
    <ellipse cx="90" cy="163" rx="55" ry="9" fill="#256b3b" opacity=".18"/>
    <path d="M47 145 Q38 158 54 160 L73 159 Q80 153 73 145Z M107 145 Q99 159 109 160 L128 160 Q143 157 132 145Z" fill="#ff9600"/>
    <path d="M38 61 Q13 78 20 115 Q26 132 44 111Z M140 61 Q165 78 160 115 Q155 132 137 111Z" fill="#42ad12"/>
    <path d="M36 51 Q29 29 37 20 Q52 23 65 37 Q90 29 116 37 Q132 22 144 20 Q152 33 143 53 Q155 73 151 105 Q147 151 91 154 Q36 151 29 108 Q25 74 36 51Z" fill="#58cc02"/>
    <ellipse cx="90" cy="111" rx="39" ry="35" fill="#fff2c6"/>
    <path d="M65 113 l5 5 5-5 M85 118 l5 5 5-5 M105 113 l5 5 5-5" fill="none" stroke="#e7ce82" strokeWidth="3" strokeLinecap="round"/>
    <ellipse cx="62" cy="69" rx="25" ry="28" fill="#fffdf1"/><ellipse cx="118" cy="69" rx="25" ry="28" fill="#fffdf1"/>
    <ellipse cx="69" cy="70" rx="10" ry="14" fill="#34434a"/><ellipse cx="111" cy="70" rx="10" ry="14" fill="#34434a"/>
    <circle cx="72" cy="65" r="3.5" fill="white"/><circle cx="114" cy="65" r="3.5" fill="white"/>
    <path d="M80 84 Q90 78 100 84 L92 97 Q90 100 88 97Z" fill="#ff9600"/>
    <path d="M43 43 Q55 36 69 42 M111 42 Q125 36 138 43" stroke="#42ad12" strokeWidth="5" fill="none" strokeLinecap="round"/>
  </svg>;
}
export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    home: <><path d="M3 11 12 3l9 8v9h-6v-6H9v6H3z"/></>,
    book: <><path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1z"/><path d="M12 6v14"/></>,
    chart: <><rect x="3" y="13" width="5" height="8" rx="1"/><rect x="10" y="8" width="5" height="13" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></>,
    award: <><circle cx="12" cy="9" r="6"/><path d="m8 14-2 7 6-3 6 3-2-7"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21q0-8 8-8t8 8"/></>,
    flame: <path d="M12 2q2 6 6 9 4 5 0 9-6 5-12 0-5-5 0-11 0 5 3 5-1-6 3-12z"/>,
    bolt: <path d="m13 2-9 12h7l-1 8 10-13h-7z"/>,
    crown: <path d="m3 7 5 5 4-8 4 8 5-5-2 12H5z"/>,
    search: <><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></>,
    grid: <><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="14" y="3" width="7" height="8" rx="2"/><rect x="3" y="14" width="8" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    path: <><circle cx="6" cy="5" r="2"/><circle cx="18" cy="19" r="2"/><path d="M8 5h8q7 4 0 7H8q-7 4 0 7h8"/></>,
    check: <path d="m4 12 5 5L20 6"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 3"/></>,
    arrow: <path d="m9 5 7 7-7 7"/>,
    flag: <><path d="M5 22V3"/><path d="M5 4q4-3 8 0t7 0v10q-4 3-8 0t-7 0z"/></>,
    close: <path d="m5 5 14 14M19 5 5 19"/>,
    menu: <><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></>,
    restart: <><path d="M3 12a9 9 0 1 1 3 7"/><path d="m3 22 0-5h5"/></>,
    pause: <><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.book}</svg>;
}
