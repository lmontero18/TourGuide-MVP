'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { outboundMediaSpec, outboundMime } from '@/lib/whatsapp/outboundMedia'
import { renderPdfPreview } from '@/lib/pdfPreview'

// Tope por envio, como WhatsApp Web.
export const MAX_FILES = 10

export interface Attachment {
  id: string
  file: File
  // La foto o, con vista previa, la primera pagina del PDF. Se libera al quitarlo.
  url: string | null
  // Solo PDF, cuando termina de leerse.
  pages: number | null
  loading: boolean
}

export type RejectReason = 'type' | 'size'

// Archivos elegidos en el chat y todavia sin mandar. Con `preview` (flag
// filePreview) acepta Word y Excel y dibuja la primera pagina de los PDF.
export function useAttachments(preview: boolean) {
  const [files, setFiles] = useState<Attachment[]>([])
  // URLs por archivo: un PDF puede terminar de dibujarse cuando ya lo quitaron.
  const urls = useRef(new Map<string, string | null>())

  const release = useCallback((id: string) => {
    const url = urls.current.get(id)
    if (url) URL.revokeObjectURL(url)
    urls.current.delete(id)
  }, [])

  useEffect(() => {
    const open = urls.current
    return () => [...open.keys()].forEach(release)
  }, [release])

  const drawPdf = async (id: string, file: File) => {
    let next: Partial<Attachment> = { loading: false }
    try {
      const { image, pages } = await renderPdfPreview(file)
      if (!urls.current.has(id)) return
      const url = URL.createObjectURL(image)
      urls.current.set(id, url)
      next = { loading: false, url, pages }
    } catch {
      // Con contraseña o dañado: queda la tarjeta con el nombre, se puede mandar igual.
    }
    setFiles((prev) => prev.map((a) => (a.id === id ? { ...a, ...next } : a)))
  }

  // Devuelve lo agregado y, si algo no entro, por que.
  const add = (list: FileList | File[]): { added: Attachment[]; rejected: RejectReason | null } => {
    const all = Array.from(list, (f) => {
      const type = preview ? outboundMime(f.type, f.name) : f.type
      return type === f.type ? f : new File([f], f.name, { type, lastModified: f.lastModified })
    })
    // Tipo o tamaño invalido: se avisa al agregarlo, no al enviar.
    const specOf = (f: File) => outboundMediaSpec(f.type, preview)
    const valid = all.filter((f) => f.size <= (specOf(f)?.maxBytes ?? -1))
    const rejected = valid.length === all.length ? null : all.some((f) => !specOf(f)) ? 'type' : 'size'

    const added = valid.slice(0, MAX_FILES - files.length).map((file): Attachment => {
      const id = crypto.randomUUID()
      const url = file.type.startsWith('image/') ? URL.createObjectURL(file) : null
      urls.current.set(id, url)
      return { id, file, url, pages: null, loading: preview && file.type === 'application/pdf' }
    })
    if (added.length) setFiles((prev) => [...prev, ...added])
    added.filter((a) => a.loading).forEach((a) => void drawPdf(a.id, a.file))
    return { added, rejected }
  }

  const remove = (id: string) => {
    release(id)
    setFiles((prev) => prev.filter((a) => a.id !== id))
  }

  const clear = () => {
    files.forEach((a) => release(a.id))
    setFiles([])
  }

  return { files, add, remove, clear }
}
