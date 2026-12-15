// Small shared pieces: language, links, a Markdown reader for entry bodies.
import { createContext, useContext, type ReactNode } from 'react'
import type { Lang } from '../data/types'
import { Link as ShellLink } from '@dajiaohuang/orbcraft/react/shell'
import { href, type Route } from './route'

export const LangContext = createContext<Lang>('zh')
export const useLang = () => useContext(LangContext)
export const T = ({ en, zh }: { en: string, zh: string }) => <>{useLang() === 'zh' ? zh : en}</>
export const useT = () => { const lang = useLang(); return (en: string, zh: string) => lang === 'zh' ? zh : en }

export function Link({ to, children, className, title }: { to: Route, children: ReactNode, className?: string, title?: string }) {
  return <ShellLink to={href(to)} className={className} title={title}>{children}</ShellLink>
}

// Entry bodies are Markdown written for this site: headings (###), paragraphs, lists, **bold** and *italic*.
// Nothing else is interpreted, and no HTML passes through.
export function Markdown({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, '').split(/\n{2,}/)
  return <>{blocks.map((block, i) => {
    const lines = block.split('\n')
    const heading = /^(#{2,4})\s+(.*)$/.exec(lines[0])
    if (heading && lines.length === 1) return <h3 key={i}>{inline(heading[2])}</h3>
    if (heading) return <div key={i}><h3>{inline(heading[2])}</h3><Markdown text={lines.slice(1).join('\n')} /></div>
    if (lines.every(l => /^\s*([-*]|\d+\.)\s+/.test(l))) {
      const ordered = /^\s*\d+\./.test(lines[0])
      const items = lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*([-*]|\d+\.)\s+/, ''))}</li>)
      return ordered ? <ol key={i}>{items}</ol> : <ul key={i}>{items}</ul>
    }
    return <p key={i}>{inline(lines.join(' '))}</p>
  })}</>
}

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|_([^_]+)_/g
  let last = 0, m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push(m[1] ? <strong key={m.index}>{m[1]}</strong> : <em key={m.index}>{m[2] ?? m[3]}</em>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}
