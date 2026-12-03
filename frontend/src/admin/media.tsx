import AddPhotoAlternate from '@mui/icons-material/AddPhotoAlternate'
import CloudUpload from '@mui/icons-material/CloudUpload'
import Delete from '@mui/icons-material/Delete'
import ImageIcon from '@mui/icons-material/Image'
import {
  Box, Button, Card, CardActionArea, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, LinearProgress,
  Stack, TextField, Tooltip, Typography,
} from '@mui/material'
import { useRef, useState } from 'react'
import { api, mediaUrl, qs } from '../api/client'
import type { MediaItem, Paged } from '../api/types'
import { fileSize } from '../shared/format'
import { useLoad, useNotify } from './ui'

/**
 * Görseller yüklenmeden önce tarayıcıda küçültülür ve WebP'ye çevrilir (en fazla 2400 px, ~%82 kalite):
 * site hızlı açılır (SEO: Core Web Vitals), sunucuya ek kütüphane gerekmez. GIF ve küçük dosyalar olduğu gibi gider.
 */
export async function prepareImage(file: File, maxSide = 2400): Promise<{ blob: Blob; name: string; width: number; height: number }> {
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) throw new Error('Görsel okunamadı. JPG, PNG veya WebP yükleyin.')
  const { width, height } = bitmap
  if (file.type === 'image/gif' || (file.size < 250_000 && Math.max(width, height) <= maxSide && file.type === 'image/webp'))
    return { blob: file, name: file.name, width, height }
  const scale = Math.min(1, maxSide / Math.max(width, height))
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.82))
  if (!blob) return { blob: file, name: file.name, width, height }
  return { blob, name: file.name.replace(/\.\w+$/, '') + '.webp', width: w, height: h }
}

export async function uploadImage(file: File, alt?: string): Promise<MediaItem> {
  const img = await prepareImage(file)
  const fd = new FormData()
  fd.append('file', img.blob, img.name)
  fd.append('width', String(img.width))
  fd.append('height', String(img.height))
  if (alt) fd.append('alt', alt)
  return api.post<MediaItem>('/admin/media', fd)
}

export function UploadButton({ onUploaded, multiple, label = 'Görsel yükle' }: { onUploaded: (m: MediaItem[]) => void; multiple?: boolean; label?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(0)
  const notify = useNotify()
  async function handle(files: FileList | null) {
    if (!files?.length) return
    const list = Array.from(files)
    setBusy(list.length)
    const done: MediaItem[] = []
    for (const f of list) {
      try {
        done.push(await uploadImage(f, f.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ')))
      } catch (e) {
        notify.error(e)
      }
      setBusy((b) => b - 1)
    }
    if (done.length) {
      notify.ok(`${done.length} görsel yüklendi.`)
      onUploaded(done)
    }
    if (ref.current) ref.current.value = ''
  }
  return (
    <>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" multiple={multiple} hidden onChange={(e) => handle(e.target.files)} />
      <Button variant="contained" startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <CloudUpload />} disabled={!!busy} onClick={() => ref.current?.click()}>
        {busy ? `Yükleniyor (${busy})…` : label}
      </Button>
    </>
  )
}

/** Form alanı: seçili görselin önizlemesi + Seç / Kaldır. */
export function MediaField({ label, value, onChange, help }: { label: string; value: string | null; onChange: (id: string | null) => void; help?: string }) {
  const [open, setOpen] = useState(false)
  const url = mediaUrl(value)
  return (
    <Box>
      <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.75 }}>
        {label}
      </Typography>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <Box
          onClick={() => setOpen(true)}
          sx={{ width: 160, height: 100, borderRadius: 2, border: '1px dashed #CFC6B5', bgcolor: '#FAF8F4', display: 'grid', placeItems: 'center', overflow: 'hidden', cursor: 'pointer', flexShrink: 0 }}
        >
          {url ? <Box component="img" src={url} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <ImageIcon sx={{ color: '#CFC6B5', fontSize: 36 }} />}
        </Box>
        <Stack spacing={1}>
          <Button variant="outlined" size="small" startIcon={<AddPhotoAlternate />} onClick={() => setOpen(true)}>
            {value ? 'Değiştir' : 'Görsel seç'}
          </Button>
          {value && (
            <Button size="small" color="error" onClick={() => onChange(null)}>
              Kaldır
            </Button>
          )}
        </Stack>
      </Stack>
      {help && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
          {help}
        </Typography>
      )}
      {open && (
        <MediaPicker
          onClose={() => setOpen(false)}
          onPick={(m) => {
            onChange(m.id)
            setOpen(false)
          }}
        />
      )}
    </Box>
  )
}

export function MediaPicker({ onClose, onPick }: { onClose: () => void; onPick: (m: MediaItem) => void }) {
  const [q, setQ] = useState('')
  const { data, loading, reload } = useLoad(() => api.get<Paged<MediaItem>>(`/admin/media${qs({ q, pageSize: 60 })}`), [q])
  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Görsel seç</DialogTitle>
      <DialogContent dividers>
        <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
          <TextField placeholder="Ara…" value={q} onChange={(e) => setQ(e.target.value)} />
          <UploadButton
            onUploaded={(m) => {
              reload()
              if (m.length === 1) onPick(m[0])
            }}
          />
        </Stack>
        {loading && <LinearProgress />}
        <Grid container spacing={1.5}>
          {data?.items.map((m) => (
            <Grid key={m.id} size={{ xs: 6, sm: 4, md: 3 }}>
              <Card>
                <CardActionArea onClick={() => onPick(m)}>
                  <Box component="img" src={mediaUrl(m.id)} alt={m.alt ?? ''} loading="lazy" sx={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', display: 'block' }} />
                  <Typography variant="caption" noWrap sx={{ display: 'block', px: 1, py: 0.5 }}>
                    {m.alt || m.fileName}
                  </Typography>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
        {data && !data.items.length && (
          <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
            Henüz görsel yok. Yukarıdan yükleyin.
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Kapat</Button>
      </DialogActions>
    </Dialog>
  )
}

/** Medya kütüphanesi sayfası. */
export function MediaLibrary() {
  const [q, setQ] = useState('')
  const notify = useNotify()
  const { data, loading, reload, setData } = useLoad(() => api.get<Paged<MediaItem>>(`/admin/media${qs({ q, pageSize: 120 })}`), [q])
  async function saveAlt(m: MediaItem, alt: string) {
    if ((m.alt ?? '') === alt) return
    try {
      const u = await api.put<MediaItem>(`/admin/media/${m.id}`, { alt })
      setData((d) => d && { ...d, items: d.items.map((x) => (x.id === u.id ? u : x)) })
      notify.ok('Açıklama kaydedildi.')
    } catch (e) {
      notify.error(e)
    }
  }
  async function remove(m: MediaItem) {
    try {
      await api.del(`/admin/media/${m.id}`)
      notify.ok('Görsel silindi.')
      reload()
    } catch (e) {
      notify.error(e)
    }
  }
  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2, alignItems: { sm: 'center' } }}>
        <TextField placeholder="Dosya adı veya açıklamada ara…" value={q} onChange={(e) => setQ(e.target.value)} sx={{ maxWidth: 360 }} />
        <Box sx={{ flex: 1 }} />
        <UploadButton multiple onUploaded={() => reload()} label="Görsel yükle (çoklu)" />
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Görseller otomatik olarak küçültülüp WebP'ye çevrilir. "Açıklama" alanı arama motorları ve görme engelli ziyaretçiler için önemlidir (alt metin).
      </Typography>
      {loading && <LinearProgress />}
      <Grid container spacing={2}>
        {data?.items.map((m) => (
          <Grid key={m.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
            <Card>
              <Box component="a" href={mediaUrl(m.id)} target="_blank" rel="noopener">
                <Box component="img" src={mediaUrl(m.id)} alt={m.alt ?? ''} loading="lazy" sx={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', display: 'block' }} />
              </Box>
              <Box sx={{ p: 1.5 }}>
                <TextField label="Açıklama (alt metin)" defaultValue={m.alt ?? ''} onBlur={(e) => saveAlt(m, e.target.value)} />
                <Stack direction="row" sx={{ mt: 1, alignItems: 'center' }}>
                  <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }} noWrap>
                    {m.width}×{m.height} · {fileSize(m.size)}
                  </Typography>
                  <Tooltip title="Sil">
                    <IconButton size="small" color="error" onClick={() => remove(m)} aria-label="Görseli sil">
                      <Delete fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Box>
            </Card>
          </Grid>
        ))}
      </Grid>
      {data && !data.items.length && (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
          Kütüphane boş.
        </Typography>
      )}
    </Box>
  )
}
