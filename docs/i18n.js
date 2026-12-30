import { english } from './en.js'

const storageKey = 'cele-ui-language'
export let language = 'pl'
export let locale = 'pl-PL'

export function preferredLanguage() {
  const params = new URLSearchParams(location.search)
  const requested = params.get('lang')
  if (requested === 'en' || requested === 'pl') return requested
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved==='pl' || saved==='en') return saved
  } catch { /* Język nadal można zmienić w tej karcie. */ }
  // Zainstalowana aplikacja może mieć osobny, pusty profil.
  return params.get('defaultLang')==='en' ? 'en' : 'pl'
}

// Wyłącznie teksty aplikacji. Treść wpisu dołączamy dopiero po tłumaczeniu.
export function msg(source, code = language) {
  if (code === 'pl') return source
  const key = source.trim()
  return Object.hasOwn(english,key) ? source.replace(key,english[key]) : source
}

// Zapamiętaj węzły szablonu przed pierwszym odczytem bazy. Nie skanuj
// wyrenderowanych list ani pól użytkownika przy przełączaniu języka.
function bindTemplate(root, bindings) {
  const walker = document.createTreeWalker(root,NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) {
      const source = node.data
      if (Object.hasOwn(english,source.trim())) bindings.push(()=>{node.data = msg(source)})
      continue
    }
    if (node.localName==='template') bindTemplate(node.content,bindings)
    for (const attr of node.attributes) {
      if (!['aria-label','title','placeholder','alt','label','content'].includes(attr.name)) continue
      const source = attr.value
      if (Object.hasOwn(english,source)) bindings.push(()=>{attr.value = msg(source)})
    }
  }
}

// Komunikaty systemowe zmieniają się też po uruchomieniu, np. po pobraniu aktualizacji.
export function translateStatus(node, previous) {
  const text = node.textContent
  if (!text) return
  const source = previous === 'pl' ? text : Object.keys(english).find(key=>english[key]===text)
  if (source && Object.hasOwn(english,source)) node.textContent = msg(source)
}

export function setupLanguage(trial, refresh) {
  const select = document.getElementById('uiLanguage')
  const bindings = []
  bindTemplate(document,bindings)
  function apply(code) {
    language = code
    locale = code==='en' ? 'en-GB' : 'pl-PL'
    document.documentElement.lang = code
    select.value = code
    for (const update of bindings) update()
    const manifest = document.querySelector('link[rel=manifest]')
    if (manifest) manifest.href = code==='en' ? 'manifest-en.webmanifest' : 'manifest.webmanifest'
    const practice = document.getElementById('open-trial')
    if (practice) practice.href = code==='en' ? 'proba.html?lang=en' : 'proba.html'
    document.getElementById('lesson-practice').href = 'proba.html?practice=notes&lang='+code
    for (const link of document.querySelectorAll('[data-organize]')) link.href = 'proba.html?practice=organize&lang='+code
  }
  apply(preferredLanguage())
  if (!trial && language==='en') {
    // Zaproszenie ustawia język pierwszej wizyty, zachowując wcześniejszy wybór.
    try {
      if (!localStorage.getItem(storageKey)) localStorage.setItem(storageKey,language)
    } catch { /* Brak trwałego magazynu nie blokuje startu. */ }
  }
  select.onchange = () => {
    const code = select.value
    if ((code!=='pl' && code!=='en') || code===language) return
    const previous = language
    document.getElementById('menu').close()
    apply(code)
    refresh(previous)
    if (trial) return
    const warning = document.getElementById('language-warning')
    const url = new URL(location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.delete('lang')
      history.replaceState(null,'',url)
    }
    try {
      localStorage.setItem(storageKey,code)
      warning.hidden = true
    } catch { warning.hidden = false }
  }
}
