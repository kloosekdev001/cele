export const themes = {light:'Jasny', sage:'Szałwia', sepia:'Sepia', dark:'Ciemny', oled:'OLED'}
export const sizes = {normal:'Zwykły', large:'Duży', larger:'Bardzo duży'}
export const statuses = {active:'Na liście', idea:'Pomysły', later:'Odłożone', done:'Osiągnięte'}
const schema = 2

function exactly(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))
}
const option = (choices, value) => typeof value === 'string' && Object.hasOwn(choices, value)
function validateSettings(settings) {
  if (!exactly(settings, ['theme','size']) ||
      !option(themes, settings.theme) || !option(sizes, settings.size)) {
    throw new Error('Nieprawidłowe ustawienia.')
  }
}

function timestamp(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
}
function date(value) {
  return value === '' || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !value.startsWith('0000') && timestamp(value + 'T00:00:00.000Z'))
}

const fields = ['id','title','description','criterion','target','status','created','modified',
  'statusAt','achievements','trashed','position']

function validateList({goals, order}) {
  if (!Array.isArray(goals) || !Array.isArray(order)) throw new Error('Brak listy celów.')
  const ids = new Set(), active = new Set()
  for (const goal of goals) {
    if (!exactly(goal, fields) || typeof goal.id !== 'string' ||
        !/^[a-z0-9-]{1,64}$/i.test(goal.id) || ids.has(goal.id) ||
        typeof goal.title !== 'string' || !goal.title.trim() ||
        typeof goal.description !== 'string' || typeof goal.criterion !== 'string' ||
        !date(goal.target) || !option(statuses, goal.status) ||
        ![goal.created, goal.modified, goal.statusAt].every(timestamp) ||
        !Array.isArray(goal.achievements) || !goal.achievements.every(timestamp) ||
        (goal.status === 'done' && goal.achievements.at(-1) !== goal.statusAt) ||
        (goal.trashed !== null && !timestamp(goal.trashed)) ||
        (goal.trashed && goal.status === 'active'
          ? !Number.isSafeInteger(goal.position) || goal.position < 0 : goal.position !== null)) {
      throw new Error('Nieprawidłowy lub powtórzony wpis.')
    }
    ids.add(goal.id)
    if (!goal.trashed && goal.status === 'active') active.add(goal.id)
  }
  if (order.length !== active.size || !order.every(id => active.delete(id))) {
    throw new Error('Nieprawidłowa kolejność celów.')
  }
}

export function exportText({settings, goals, order}, date) {
  return JSON.stringify({app:'cele', schema, exportedAt:date, settings, goals, order}, null, 2)
}

export async function readBackup(file) {
  if (!/\.json$/i.test(file.name)) throw new Error('Wybierz kopię Cele w formacie JSON.')
  let copy
  try { copy = JSON.parse(await file.text()) }
  catch { throw new Error('Nie udało się odczytać pliku JSON.') }
  if (copy?.app !== 'cele') throw new Error('To nie jest kopia Cele.')
  if (![1,schema].includes(copy.schema)) throw new Error('Ta wersja kopii nie jest obsługiwana.')
  const keys = ['app','schema','exportedAt','settings']
  if (copy.schema === schema) keys.push('goals','order')
  if (!exactly(copy, keys) || !timestamp(copy.exportedAt)) throw new Error('Nieprawidłowa struktura kopii.')
  const {settings, goals, order} = copy
  validateSettings(settings)
  // Stara kopia nie zawierała wpisów. Jej przywrócenie nigdy nie kasuje istniejących celów.
  if (copy.schema === 1) return {settings}
  validateList(copy)
  return {settings, goals, order}
}

export function openDatabase(onClose) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('cele', 2)
    req.onupgradeneeded = event => {
      if (event.oldVersion < 1) req.result.createObjectStore('preferences')
      if (event.oldVersion < 2) req.result.createObjectStore('lists')
    }
    req.onerror = req.onblocked = () => reject(new Error('Nie można otworzyć bazy Cele.'))
    req.onsuccess = () => {
      const db = req.result
      db.onversionchange = () => { db.close(); onClose() }
      db.onclose = onClose
      resolve(db)
    }
  })
}

// Numer rewizji, ustawienia oraz wpisy z kolejnością zmieniają się w jednej transakcji.
export function snapshot(db, patch, revision) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['preferences','lists'], patch ? 'readwrite' : 'readonly')
    const prefs = tx.objectStore('preferences')
    const lists = tx.objectStore('lists')
    const read = prefs.get('current')
    const list = lists.get('goals')
    let state, reason
    list.onsuccess = () => {
      const defaults = {revision:0, settings:{theme:'light', size:'normal'}, lastExport:null}
      state = {...(read.result ?? defaults), ...(list.result ?? {goals:[], order:[]})}
      try {
        if (patch) {
          if (state.revision !== revision) throw new Error('conflict')
          state = {...state, ...patch, revision:revision + 1}
        }
        validateSettings(state.settings)
        validateList(state)
        if (!patch) return
        const {goals, order, ...metadata} = state
        prefs.put(metadata, 'current')
        if (patch.goals || patch.order) lists.put({goals, order}, 'goals')
      } catch (error) {
        reason = error
        tx.abort()
      }
    }
    tx.onabort = () => reject(reason || tx.error)
    tx.oncomplete = () => resolve(state)
  })
}
