// Primera pagina de un PDF como imagen, para verlo antes de mandarlo. Solo
// navegador. pdf.js se baja recien al adjuntar un PDF; la version legacy trae
// lo que les falta a los navegadores que no estan al dia.
const MAX_WIDTH = 1200
const MAX_HEIGHT = 1600

export async function renderPdfPreview(file: File): Promise<{ image: Blob; pages: number }> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString()

  const task = pdfjs.getDocument({ data: await file.arrayBuffer() })
  try {
    const pdf = await task.promise
    const page = await pdf.getPage(1)
    const size = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: Math.min(MAX_WIDTH / size.width, MAX_HEIGHT / size.height) })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    await page.render({ canvas, viewport }).promise
    const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!image) throw new Error('canvas.toBlob')
    return { image, pages: pdf.numPages }
  } finally {
    void task.destroy()
  }
}
