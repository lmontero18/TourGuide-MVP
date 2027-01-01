import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import WebChat from '@/components/webchat/WebChat'
import { createServiceClient } from '@/lib/supabase/server'
import { webLang } from '@/lib/webchat/config'
import { webChatOrg } from '@/lib/webchat/org'

interface Props {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ lang?: string | string[] }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const org = await webChatOrg(await createServiceClient(), slug)
  return {
    title: org?.config.name ?? 'Chat',
    robots: { index: false, follow: false },
    // El link del correo lleva la llave del chat en el #.
    referrer: 'no-referrer',
  }
}

// El teclado del celular achica el chat en vez de taparlo.
export const viewport: Viewport = { width: 'device-width', initialScale: 1, interactiveWidget: 'resizes-content' }

// Lo que va dentro del iframe de public/chat.js, y a donde lleva el boton
// "Seguir la conversación" del correo. Sin login.
export default async function WebChatPage({ params, searchParams }: Props) {
  const [{ slug }, { lang }] = await Promise.all([params, searchParams])
  const org = await webChatOrg(await createServiceClient(), slug)
  if (!org) notFound()
  return (
    <main className="fixed inset-0 mx-auto w-full max-w-[640px]">
      <WebChat slug={slug} lang={webLang(typeof lang === 'string' ? lang : null)} config={org.config} />
    </main>
  )
}
