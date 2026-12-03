import { Box, type SxProps, type Theme } from '@mui/material'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'

/**
 * Panelde yazılan basit Markdown'ı React öğelerine çevirir (HTML enjekte edilmez → XSS yok).
 * Sunucudaki Markdown.cs ile aynı kurallar: ## / ### başlık, - liste, 1. liste, **kalın**, *italik*, [metin](url), > alıntı.
 */
export function Markdown({ text, sx }: { text?: string | null; sx?: SxProps<Theme> }) {
  if (!text) return null
  const blocks: ReactNode[] = []
  let list: { tag: 'ul' | 'ol'; items: ReactNode[] } | null = null
  let para: string[] = []
  let k = 0
  const flushPara = () => {
    if (!para.length) return
    blocks.push(
      <p key={k++}>
        {para.map((l, i) => (
          <span key={i}>
            {i > 0 && <br />}
            {inline(l)}
          </span>
        ))}
      </p>,
    )
    para = []
  }
  const closeList = () => {
    if (!list) return
    const L = list.tag
    blocks.push(<L key={k++}>{list.items}</L>)
    list = null
  }
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    const t = raw.trim()
    if (!t) {
      flushPara()
      closeList()
      continue
    }
    const h3 = t.startsWith('### ')
    const h2 = !h3 && (t.startsWith('## ') || t.startsWith('# '))
    if (h3 || h2) {
      flushPara()
      closeList()
      const content = inline(t.replace(/^#+\s/, ''))
      blocks.push(h3 ? <h3 key={k++}>{content}</h3> : <h2 key={k++}>{content}</h2>)
      continue
    }
    if (t.startsWith('> ')) {
      flushPara()
      closeList()
      blocks.push(<blockquote key={k++}>{inline(t.slice(2))}</blockquote>)
      continue
    }
    const ul = /^[-*]\s/.test(t)
    const ol = /^\d+[.)]\s/.exec(t)
    if (ul || ol) {
      flushPara()
      const tag = ul ? 'ul' : 'ol'
      if (!list || list.tag !== tag) {
        closeList()
        list = { tag, items: [] }
      }
      list.items.push(<li key={list.items.length}>{inline(ul ? t.slice(2) : t.slice(ol![0].length))}</li>)
      continue
    }
    closeList()
    para.push(t)
  }
  flushPara()
  closeList()
  return (
    <Box className="md" sx={sx}>
      {blocks}
    </Box>
  )
}

const TOKEN = /(\*\*(.+?)\*\*)|(\[([^\]]+)\]\(([^)\s]+)\))|(\*(?!\s)(.+?)(?<!\s)\*)/g

function inline(s: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let i = 0
  for (const m of s.matchAll(TOKEN)) {
    if (m.index! > last) out.push(s.slice(last, m.index))
    if (m[1]) out.push(<strong key={i++}>{inline(m[2])}</strong>)
    else if (m[3]) out.push(link(m[4], m[5], i++))
    else if (m[6]) out.push(<em key={i++}>{m[7]}</em>)
    last = m.index! + m[0].length
  }
  if (last < s.length) out.push(s.slice(last))
  return out
}

function link(label: string, href: string, key: number) {
  if (href.startsWith('/') && !href.startsWith('//'))
    return (
      <RouterLink key={key} to={href}>
        {label}
      </RouterLink>
    )
  if (/^(https?:|tel:|mailto:)/.test(href))
    return (
      <a key={key} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
        {label}
      </a>
    )
  return <span key={key}>{label}</span>
}
