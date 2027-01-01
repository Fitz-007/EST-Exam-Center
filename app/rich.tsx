'use client';
import katex from 'katex';
export function Rich({ text = '' }: { text?: string }) {
  const html = String(text).replace(/\$([^$\n]+)\$/g, (_, math: string) => {
    try { return katex.renderToString(math, { throwOnError: false }); } catch { return math; }
  }).replace(/`([^`]+)`/g, '<code>$1</code>');
  return <div className="rich" dangerouslySetInnerHTML={{ __html: html }} />;
}
