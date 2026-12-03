import FormatBold from '@mui/icons-material/FormatBold'
import FormatListBulleted from '@mui/icons-material/FormatListBulleted'
import InsertLink from '@mui/icons-material/InsertLink'
import Title from '@mui/icons-material/Title'
import {
  Box, FormControlLabel, IconButton, InputAdornment, ListItemIcon, MenuItem, Paper, Stack, Switch, Tab, Tabs, TextField, Tooltip, Typography,
} from '@mui/material'
import { useRef, useState, type ReactNode } from 'react'
import { ICONS } from '../../shared/icons'
import { Markdown } from '../../shared/Markdown'
import { slugify } from '../../shared/format'
import { MediaField } from '../media'

export type FieldType = 'text' | 'textarea' | 'markdown' | 'number' | 'switch' | 'select' | 'image' | 'icon' | 'slug' | 'url' | 'date' | 'lines' | 'seo'

export interface FieldDef {
  key: string
  label: string
  type?: FieldType
  required?: boolean
  help?: string
  max?: number
  half?: boolean
  /** slug: hangi alandan üretilecek; seo: başlık/açıklama alanlarının yedeği. */
  from?: string
  /** slug alanı için adres öneki (ör. /hizmetler/). */
  prefix?: string
  options?: { value: string; label: string }[] | (() => { value: string; label: string }[])
}

type Rec = Record<string, unknown>

export function FieldEditor({ f, value, onChange, record, setField }: { f: FieldDef; value: unknown; onChange: (v: unknown) => void; record: Rec; setField: (k: string, v: unknown) => void }) {
  const str = (value as string | null) ?? ''
  const counter = f.max ? `${str.length}/${f.max}` : undefined
  const helper = [f.help, counter].filter(Boolean).join(' · ') || undefined
  switch (f.type ?? 'text') {
    case 'switch':
      return <FormControlLabel control={<Switch checked={!!value} onChange={(e) => onChange(e.target.checked)} />} label={f.label} />
    case 'number':
      return <TextField label={f.label} type="number" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} helperText={f.help} required={f.required} />
    case 'textarea':
    case 'lines':
      return <TextField label={f.label} value={str} onChange={(e) => onChange(e.target.value)} multiline minRows={f.type === 'lines' ? 4 : 3} helperText={f.type === 'lines' ? `${f.help ?? ''} Her satıra bir madde yazın.` : helper} required={f.required} slotProps={{ htmlInput: { maxLength: f.max } }} />
    case 'markdown':
      return <MarkdownEditor label={f.label} value={str} onChange={onChange} help={f.help} />
    case 'image':
      return <MediaField label={f.label} value={(value as string) ?? null} onChange={onChange} help={f.help} />
    case 'date':
      return <TextField label={f.label} type="date" value={str ? str.slice(0, 10) : ''} onChange={(e) => onChange(e.target.value ? `${e.target.value}T09:00:00Z` : null)} slotProps={{ inputLabel: { shrink: true } }} helperText={f.help} />
    case 'select': {
      const opts = typeof f.options === 'function' ? f.options() : (f.options ?? [])
      return (
        <TextField select label={f.label} value={str} onChange={(e) => onChange(e.target.value || null)} helperText={f.help}>
          <MenuItem value="">
            <em>— Seçilmedi —</em>
          </MenuItem>
          {opts.map((o) => (
            <MenuItem key={o.value} value={o.value}>
              {o.label}
            </MenuItem>
          ))}
        </TextField>
      )
    }
    case 'icon':
      return (
        <TextField select label={f.label} value={str || 'LocalShipping'} onChange={(e) => onChange(e.target.value)}>
          {Object.entries(ICONS).map(([k, { label, C }]) => (
            <MenuItem key={k} value={k}>
              <ListItemIcon>
                <C fontSize="small" />
              </ListItemIcon>
              {label}
            </MenuItem>
          ))}
        </TextField>
      )
    case 'slug':
      return (
        <TextField
          label={f.label}
          value={str}
          onChange={(e) => onChange(slugify(e.target.value) + (e.target.value.endsWith('-') || e.target.value.endsWith(' ') ? '-' : ''))}
          onBlur={() => onChange(slugify(str || String(record[f.from ?? 'title'] ?? '')))}
          helperText={f.help ?? 'Boş bırakırsanız başlıktan üretilir. Yayındaki bir sayfanın adresini değiştirirseniz Yönlendirmeler\'e eski adresi ekleyin.'}
          slotProps={{ input: { startAdornment: <InputAdornment position="start">{f.prefix ?? '/'}</InputAdornment> } }}
        />
      )
    case 'seo':
      return <SeoEditor record={record} setField={setField} prefix={f.prefix ?? '/'} />
    default:
      return <TextField label={f.label} value={str} onChange={(e) => onChange(e.target.value)} required={f.required} helperText={helper} slotProps={{ htmlInput: { maxLength: f.max } }} />
  }
}

/** Basit Markdown düzenleyici: araç çubuğu + önizleme. */
function MarkdownEditor({ label, value, onChange, help }: { label: string; value: string; onChange: (v: string) => void; help?: string }) {
  const [tab, setTab] = useState(0)
  const ref = useRef<HTMLTextAreaElement>(null)
  const wrap = (before: string, after = '', placeholder = 'metin') => {
    const el = ref.current
    if (!el) return
    const s = el.selectionStart
    const e = el.selectionEnd
    const sel = value.slice(s, e) || placeholder
    const next = value.slice(0, s) + before + sel + after + value.slice(e)
    onChange(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(s + before.length, s + before.length + sel.length)
    })
  }
  const linePrefix = (p: string) => {
    const el = ref.current
    if (!el) return
    const s = value.lastIndexOf('\n', el.selectionStart - 1) + 1
    onChange(value.slice(0, s) + p + value.slice(s))
  }
  const tool = (title: string, icon: ReactNode, fn: () => void) => (
    <Tooltip title={title}>
      <IconButton size="small" onClick={fn} disabled={tab === 1}>
        {icon}
      </IconButton>
    </Tooltip>
  )
  return (
    <Paper variant="outlined" sx={{ borderRadius: 2 }}>
      <Stack direction="row" sx={{ px: 1, borderBottom: '1px solid #E7E2D8', alignItems: 'center' }}>
        <Typography variant="body2" sx={{ fontWeight: 600, mr: 1 }}>
          {label}
        </Typography>
        {tool('Ara başlık', <Title fontSize="small" />, () => linePrefix('## '))}
        {tool('Kalın', <FormatBold fontSize="small" />, () => wrap('**', '**'))}
        {tool('Madde', <FormatListBulleted fontSize="small" />, () => linePrefix('- '))}
        {tool('Bağlantı', <InsertLink fontSize="small" />, () => wrap('[', '](/teklif-al)', 'bağlantı metni'))}
        <Box sx={{ flex: 1 }} />
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ minHeight: 40, '& .MuiTab-root': { minHeight: 40, py: 0 } }}>
          <Tab label="Yaz" />
          <Tab label="Önizle" />
        </Tabs>
      </Stack>
      {tab === 0 ? (
        <Box
          component="textarea"
          ref={ref}
          value={value}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)}
          sx={{ width: '100%', minHeight: 320, border: 0, outline: 0, p: 2, font: '14px/1.7 ui-monospace, SFMono-Regular, Menlo, monospace', resize: 'vertical', bgcolor: 'transparent', boxSizing: 'border-box' }}
        />
      ) : (
        <Box sx={{ p: 2, minHeight: 320 }}>
          <Markdown text={value} />
        </Box>
      )}
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', px: 2, pb: 1 }}>
        {help ?? '## Ara başlık · - madde · **kalın** · [bağlantı](/adres) · boş satır = yeni paragraf'}
      </Typography>
    </Paper>
  )
}

/** Google arama sonucu önizlemesi + karakter sayaçları. */
function SeoEditor({ record, setField, prefix }: { record: Rec; setField: (k: string, v: unknown) => void; prefix: string }) {
  const title = (record.seoTitle as string) || (record.title as string) || ''
  const desc = (record.seoDescription as string) || (record.summary as string) || (record.excerpt as string) || (record.subtitle as string) || ''
  const url = `${location.host}${prefix}${(record.slug as string) || ''}`
  const tLen = ((record.seoTitle as string) ?? '').length
  const dLen = ((record.seoDescription as string) ?? '').length
  return (
    <Stack spacing={2}>
      <Typography variant="subtitle2">Arama motoru (SEO)</Typography>
      <TextField
        label="SEO başlığı"
        value={(record.seoTitle as string) ?? ''}
        onChange={(e) => setField('seoTitle', e.target.value)}
        helperText={`${tLen}/60 önerilen · Boşsa sayfa başlığı kullanılır. Ana anahtar kelimeyi başa yazın.`}
        error={tLen > 70}
        slotProps={{ htmlInput: { maxLength: 70 } }}
      />
      <TextField
        label="SEO açıklaması"
        value={(record.seoDescription as string) ?? ''}
        onChange={(e) => setField('seoDescription', e.target.value)}
        multiline
        minRows={2}
        helperText={`${dLen}/155 önerilen · Arama sonucunda görünen, tıklamaya ikna eden kısa metin.`}
        error={dLen > 170}
        slotProps={{ htmlInput: { maxLength: 170 } }}
      />
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: '#fff' }}>
        <Typography variant="caption" color="text.secondary">
          Google önizlemesi
        </Typography>
        <Typography sx={{ color: '#202124', fontSize: 13, mt: 1 }} noWrap>
          {url}
        </Typography>
        <Typography sx={{ color: '#1a0dab', fontSize: 19, lineHeight: 1.3 }} noWrap>
          {title}
        </Typography>
        <Typography sx={{ color: '#4d5156', fontSize: 14, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{desc}</Typography>
      </Paper>
    </Stack>
  )
}
