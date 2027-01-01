import { msg } from './i18n.js'
// Każda lista ma własną stronę. Filtr i kolejność dotyczą pełnego zbioru.
const size = 50
export function pages(list,label,position = {}) {
  let index = position.index || 0, filter, items = [], build
  function controls() {
    const bar = document.createElement('div')
    bar.className = 'list-pages'
    bar.setAttribute('role','group')
    const button = delta=>{
      const action = document.createElement('button')
      action.type = 'button'
      action.className = 'secondary'
      action.onclick = ()=>go(index+delta)
      return action
    }
    const select = document.createElement('select')
    select.onchange = ()=>go(select.selectedIndex)
    bar.append(select,button(-1),button(1))
    return bar
  }
  const top = controls(), bottom = controls()

  function paint() {
    const count = Math.ceil(items.length/size)
    index = Math.max(0,Math.min(index,count-1))
    position.index = index
    if (count<=1) {
      top.remove()
      bottom.remove()
    } else if (!top.parentNode) {
      list.before(top)
      list.after(bottom)
    }
    if (count>1) for (const bar of [top,bottom]) {
      const [select,prev,next] = bar.children
      bar.setAttribute('aria-label',msg(label))
      select.setAttribute('aria-label',msg('Zakres wpisów · ')+msg(label))
      prev.textContent = msg('Poprzednia')
      next.textContent = msg('Następna')
      prev.disabled = index===0
      next.disabled = index===count-1
      const options = []
      for (let i=0;i<count;i++) {
        const range = (i*size+1)+'–'+Math.min((i+1)*size,items.length)+msg(' z ')+items.length
        options.push(new Option(range,String(i)))
      }
      select.replaceChildren(...options)
      select.selectedIndex = index
    }
    const start = index*size
    if (list.tagName==='OL') list.start = start+1
    list.replaceChildren(...items.slice(start,start+size).map((item,i)=>build(item,i)))
  }
  function go(page) {
    index = page
    paint()
    top.scrollIntoView({block:'start'})
    list.querySelector('button:not(:disabled), input:not(:disabled)')?.focus({preventScroll:true})
  }
  function render(rows,make,key) {
    if (key!==filter) index = 0
    filter = key
    items = rows
    build = make
    paint()
  }
  function reveal(id) {
    const offset = items.findIndex(item=>item.id===id)
    if (offset<0 || Math.floor(offset/size)===index) return
    index = Math.floor(offset/size)
    paint()
  }
  return {render,reveal,current:()=>items.slice(index*size,(index+1)*size)}
}

// Przesunięcie na widocznej stronie wyznacza nową pozycję na całej liście.
export function dragRow(event, row, initial, move, restore) {
  if (!event.isPrimary || event.button !== 0) return
  const handle = event.currentTarget
  const start = event.clientY
  const offset = start - row.getBoundingClientRect().top
  const list = row.parentElement
  const startIndex = Array.from(list.children).indexOf(row)
  let y = start, frame, moved = false
  handle.setPointerCapture(event.pointerId)
  function position() {
    row.style.transform = ''
    const rect = row.getBoundingClientRect()
    const center = y-offset+rect.height/2
    const siblings = Array.from(list.children).filter(item => item !== row)
    const before = siblings.find(item => {
      const box = item.getBoundingClientRect()
      return center < box.top + box.height/2
    })
    if (row.nextElementSibling !== (before || null)) {
      list.insertBefore(row, before || null)
      handle.setPointerCapture(event.pointerId)
    }
    row.style.transform = 'translateY(' + (y-offset-row.getBoundingClientRect().top) + 'px)'
  }
  function scroll() {
    if (!row.isConnected || !row.getClientRects().length || !handle.hasPointerCapture(event.pointerId)) {
      restore()
      return
    }
    const delta = y < 64 ? -10 : y > innerHeight - 64 ? 10 : 0
    if (delta) {
      window.scrollBy(0,delta)
      position()
    }
    frame = requestAnimationFrame(scroll)
  }
  // Na uchwycie gest przesuwa wpis. Przewijanie przy krawędzi obsługuje scroll().
  handle.ontouchmove = e=>{ if (moved && e.cancelable) e.preventDefault() }
  handle.onpointermove = e => {
    y = e.clientY
    if (!moved && Math.abs(y-start) < 5) return
    if (!moved) {
      moved = true
      row.classList.add('dragging')
      frame = requestAnimationFrame(scroll)
    }
    position()
  }
  handle.onpointercancel = handle.onpointerup = e => {
    handle.ontouchmove = handle.onpointermove = handle.onpointerup = handle.onpointercancel = null
    cancelAnimationFrame(frame)
    if (!moved) return
    row.classList.remove('dragging')
    row.style.transform = ''
    handle.onclick = null
    const local = Array.from(list.children).indexOf(row)
    const index = initial + local - startIndex
    if (e.type === 'pointercancel' || index === initial || local < 0) restore()
    else move(index)
  }
}
