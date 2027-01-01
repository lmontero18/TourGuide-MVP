/* Chat web de Tourfy. Lo carga el codigo que pega la agencia en su pagina
   (webChatSnippet en lib/webchat/config.ts). Tambien sirve asi:
   <script src="https://www.tourfy.app/chat.js" data-agencia="mi-agencia" async></script>
   Pone el boton y, al tocarlo, el chat en un iframe (app/web-chat/[slug]). Corre
   en paginas de terceros: JavaScript sin compilar, sin dependencias, todo dentro
   de un Shadow DOM, y si algo falla no muestra nada. */
(function () {
  'use strict'
  if (window.__tourfyChat) return
  var script = document.currentScript || document.querySelector('script[src*="/chat.js"][data-agencia]')
  if (!script) return
  var src = new URL(script.src)
  var slug = script.getAttribute('data-agencia') || src.searchParams.get('agencia')
  if (!slug) return
  window.__tourfyChat = true

  var base = src.origin
  var lang = /^es/i.test(navigator.language || 'es') ? 'es' : 'en'
  var key = 'tourfy-chat:' + slug
  var phone = window.matchMedia('(max-width: 480px)')
  var saved = { token: null, seen: null }
  var open = false
  var ready = false
  var frame, button, badge, label

  // En modo privado el almacenamiento puede fallar.
  function read(store, name) {
    try { return window[store].getItem(name) } catch { return null }
  }
  function write(store, name, value) {
    try {
      if (value === null) window[store].removeItem(name)
      else window[store].setItem(name, value)
    } catch {}
  }
  function str(v) { return typeof v === 'string' && v ? v : null }

  try {
    var raw = JSON.parse(read('localStorage', key) || 'null')
    if (raw) saved = { token: str(raw.token), seen: str(raw.seen) }
  } catch {}

  function send(message) {
    if (frame && ready) frame.contentWindow.postMessage(message, base)
  }

  function loadFrame() {
    if (frame.getAttribute('src')) return
    frame.src = base + '/web-chat/' + encodeURIComponent(slug) + '?lang=' + lang
  }

  function setOpen(next, byUser) {
    open = next
    if (open) loadFrame()
    frame.className = open ? 'open' : ''
    button.className = open ? 'hide' : ''
    button.setAttribute('aria-expanded', String(open))
    // En el celular tapa toda la pagina: que no se mueva lo de atras.
    document.documentElement.style.overflow = open && phone.matches ? 'hidden' : ''
    write('sessionStorage', key + ':open', open ? '1' : null)
    send({ type: 'tourfy:open', open: open })
    if (!open && byUser) button.focus()
  }

  window.addEventListener('message', function (e) {
    if (!frame || e.origin !== base || e.source !== frame.contentWindow || !e.data) return
    var data = e.data
    if (data.type === 'tourfy:ready') {
      ready = true
      send({ type: 'tourfy:init', token: saved.token, seen: saved.seen, open: open })
    } else if (data.type === 'tourfy:save') {
      saved = { token: str(data.token), seen: str(data.seen) }
      write('localStorage', key, saved.token ? JSON.stringify(saved) : null)
    } else if (data.type === 'tourfy:close') {
      setOpen(false, true)
    } else if (data.type === 'tourfy:unread') {
      var count = Number(data.count) || 0
      badge.textContent = count > 9 ? '9+' : String(count)
      badge.style.display = count ? 'block' : 'none'
      button.setAttribute('aria-label', label + (count ? ' (' + count + ')' : ''))
    }
  })

  function mount(config) {
    label = String(config.button[lang])
    var side = config.side === 'left' ? 'left' : 'right'
    var host = document.createElement('div')
    host.id = 'tourfy-chat'
    var root = host.attachShadow({ mode: 'open' })
    var style = document.createElement('style')
    style.textContent =
      ':host{all:initial}' +
      'button,iframe{position:fixed;z-index:2147483000;' + side + ':max(20px,env(safe-area-inset-' + side + '))}' +
      'button{all:unset;box-sizing:border-box;position:fixed;z-index:2147483000;bottom:calc(20px + env(safe-area-inset-bottom));' + side + ':20px;' +
      'display:inline-flex;align-items:center;gap:10px;min-height:56px;max-width:calc(100vw - 40px);padding:0 22px 0 18px;border-radius:28px;cursor:pointer;' +
      'font:600 16px/20px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 24px rgba(12,28,20,.3)}' +
      'button:focus-visible{outline:3px solid #2563eb;outline-offset:3px}' +
      'button.hide{display:none}' +
      'i{display:none;position:absolute;top:-4px;' + side + ':-2px;box-sizing:border-box;min-width:22px;height:22px;padding:0 6px;border-radius:11px;' +
      'background:#c4261d;color:#fff;font:700 12px/22px system-ui,sans-serif;text-align:center}' +
      'iframe{display:none;bottom:20px;width:372px;max-width:calc(100vw - 40px);height:560px;max-height:calc(100vh - 40px);border:0;border-radius:20px;' +
      'background:#fff;color-scheme:light;box-shadow:0 16px 48px rgba(12,28,20,.28)}' +
      'iframe.open{display:block}' +
      '@media (max-width:480px){iframe{inset:0;width:100%;max-width:none;height:100%;height:100dvh;max-height:none;border-radius:0}}' +
      '@media print{button,iframe{display:none!important}}'

    button = document.createElement('button')
    button.type = 'button'
    button.style.background = config.color
    button.style.color = config.ink
    button.setAttribute('aria-label', label)
    button.innerHTML =
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.8A8.4 8.4 0 1 1 21 11.5z"/></svg>'
    var text = document.createElement('span')
    text.textContent = label
    badge = document.createElement('i')
    button.appendChild(text)
    button.appendChild(badge)
    button.addEventListener('click', function () { setOpen(true) })

    frame = document.createElement('iframe')
    frame.title = (lang === 'es' ? 'Chat con ' : 'Chat with ') + config.name

    root.appendChild(style)
    root.appendChild(button)
    root.appendChild(frame)
    document.body.appendChild(host)

    // Al pasar a otra pagina del sitio el chat sigue abierto. En el celular no:
    // taparia la pagina que acaba de abrir.
    if (read('sessionStorage', key + ':open') && !phone.matches) setOpen(true)
    // Ya tenia un chat: cargarlo para avisarle si le contestaron.
    else if (saved.token) loadFrame()
  }

  function start() {
    fetch(base + '/api/web-chat/' + encodeURIComponent(slug))
      .then(function (res) { return res.ok ? res.json() : null })
      .then(function (config) { if (config) mount(config) })
      .catch(function () {})
  }
  if (document.body) start()
  else document.addEventListener('DOMContentLoaded', start)
})()
