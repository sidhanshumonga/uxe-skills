'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

const NAV_ITEMS = [{ href: '/', label: 'Home' }, { href: '/docs', label: 'Docs' }];
enum Theme { Light = 'light', Dark = 'dark' }
const sizes = ['S', 'M', 'L'];

// Fetches one number for the header. The lists below are fixed, so none of them needs an empty state.
export function Header() {
  const [stars, setStars] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch('/api/stars').then((r) => r.json()).then((d) => setStars(d.count)).catch(() => setFailed(true));
  }, []);
  const ids = NAV_ITEMS.map((item) => item.href);
  return (
    <header data-ids={ids.join(',')}>
      <nav>{NAV_ITEMS.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}</nav>
      <select>{Object.values(Theme).map((t) => <option key={t}>{t}</option>)}</select>
      <div>{(['compact', 'cozy'] as const).map((d) => <button key={d}>{d}</button>)}</div>
      <div>{sizes.map((s) => <span key={s}>{s}</span>)}</div>
      {stars === null && !failed ? (
        <span aria-busy="true">{Array.from({ length: 3 }).map((_, i) => <i key={i} className="skeleton-dot" />)}</span>
      ) : (
        <span>{failed ? '' : stars}</span>
      )}
    </header>
  );
}
