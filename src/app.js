import { zipSync } from 'fflate'
import { landing, icon, esc, btn, round, two, frameUrls } from './ui.js'
import { decode, read, walk, supported, demoExif } from './read.js'
import { stats, pick, count } from './stats.js'
import { report, item, detail, paintMap } from './report.js'
import { pages, initialImages } from './plan.js'
import { makeCard, toPng } from './cards.js'

const $ = (q) => document.querySelector(q),
  root = $('#app'),
  modal = $('dialog')
const pristine = '<!doctype html>\n' + document.documentElement.outerHTML
const drafts = new Map()
let drawTimer
let all = [],
  year = 'all',
  page = 0,
  demo = false,
  errors = [],
  serial = 0,
  coverId,
  openRow,
  story,
  job,
  noticeTimer
let term = '',
  limit = 60,
  sort = 'original'
const getRows = () => pick(all, year)
function notify(msg) {
  const el = $('#notice')
  el.textContent = msg
  el.classList.add('visible')
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => el.classList.remove('visible'), 3400)
}
function download(name, data, type) {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })),
    a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 20000)
}
function open(title, html, cls = '') {
  modal.className = cls
  modal.innerHTML = `<div class="between modal-head"><h3 id="modalTitle">${esc(title)}</h3>${round('close', 'close', 'Close')}</div>${html}`
  if (!modal.open) modal.showModal()
  document.body.classList.add('modal-open')
}
function release(rows) {
  for (const row of rows) URL.revokeObjectURL(row.thumb)
}
function close() {
  if (job) job.stop = true
  if (story) {
    clearTimeout(drawTimer)
    story.version++
    const { pictures, crops, signature, dark } = story
    drafts.set(year, { pictures, crops, signature, dark })
  }
  story = null
  if (openRow?.sample) release([openRow])
  openRow = null
  modal.close()
  modal.innerHTML = ''
  document.body.classList.remove('modal-open')
}
function reset() {
  close()
  drafts.clear()
  release(all)
  all = []
  errors = []
  demo = false
  year = 'all'
  page = 0
  term = ''
  limit = 60
  sort = 'original'
  coverId = null
  for (const el of [$('#folder'), $('#files')]) el.value = ''
  render()
  window.scrollTo(0, 0)
}
function render() {
  if (!all.length) {
    root.innerHTML = landing()
    return
  }
  if (!getRows().length) year = 'all'
  const rows = getRows(),
    cover = rows.find((r) => r.id === coverId) || rows[0]
  root.innerHTML = report({ all, rows, year, page, demo, errors, cover })
  if (page) library()
  else paintMap(rows)
}
function library() {
  $('#library').innerHTML =
    `<div class="between filters"><input type="search" id="search" value="${esc(term)}" placeholder="Search filename, camera or lens" aria-label="Search photos"><select id="sort" aria-label="Sort photos">${Object.entries(
      { original: 'Import order', newest: 'Newest first', oldest: 'Oldest first', name: 'Filename' },
    )
      .map(([v, n]) => `<option value="${v}" ${sort === v ? 'selected' : ''}>${n}</option>`)
      .join('')}</select></div><div id="results"></div>`
  results()
}
function results() {
  const rows = getRows(),
    cover = rows.find((r) => r.id === coverId) || rows[0]
  const selected = rows.filter((r) =>
    [r.name, r.camera, r.lens].some((s) => s.toLowerCase().includes(term.toLowerCase())),
  )
  if (sort === 'name') selected.sort((a, b) => a.name.localeCompare(b.name))
  else if (sort !== 'original')
    selected.sort((a, b) =>
      !a.date || !b.date
        ? Number(!a.date) - Number(!b.date)
        : (a.date + (a.clock || '')).localeCompare(b.date + (b.clock || '')) *
          (sort === 'newest' ? -1 : 1),
    )
  $('#results').innerHTML =
    `<p class="note">${count(selected.length)} matches · Open a photo to inspect settings, make it the cover or remove it from this session.</p><div class="library">${selected
      .slice(0, limit)
      .map((r) => item(r, r === cover))
      .join('')}</div>${selected.length > limit ? btn('more', 'Show more', 'add', 'outline small') : ''}`
}
function info(k) {
  const content = {
    choose: [
      'Choose photos',
      `<p>Pick a selection or an entire folder. You can also drag photos into Exposure.</p><div class="import-options">${btn('files', 'Select photos', 'photo', 'primary')}${btn('folder', 'Select folder', 'folder', 'outline')}</div><p class="note">JPEG, HEIC, HEIF, PNG, WebP and AVIF. Use camera originals for the richest data. ${demo ? 'Your selection will replace the demo.' : 'Nothing is uploaded.'}</p>`,
    ],
    privacy: [
      'On this device',
      `<p>Exposure reads only the photos or folders you select. Analysis, the map and story rendering run in this tab. The app has no upload endpoint, analytics or cloud account.</p><p>Thumbnails and camera records stay in memory. Clear the session or reload to release them. The app doesn’t write to your originals.</p><p>Downloaded cards contain visible photos and text, including any credit you enter. They omit original file names, EXIF and GPS. Check what’s visible before sharing.</p>${btn('offline', 'Save the offline app', 'down', 'outline small')}`,
    ],
    credits: [
      'Credits & methods',
      `<p>Exposure uses the original capture date, then the creation date in EXIF. File modification dates are ignored. Time uses the camera clock. In ties, the earliest hour or month is shown.</p><p>Focal length uses the recorded physical millimeters. Colors are a sample of each frame, grouped by similar RGB values and ordered by brightness. Each picture has equal weight.</p><p>The map is approximate. Country outlines come from Natural Earth via world-atlas. The demo uses twelve AI-generated photographs and illustrative camera data.</p><p><a href="https://github.com/maxzhirnov/exposure" target="_blank" rel="noopener noreferrer">Source code on GitHub ↗</a></p><details><summary>Open-source notices</summary><pre>${esc($('#notices').content.textContent)}</pre></details>`,
    ],
    clear: [
      'Clear this session?',
      `<p>This removes the current collection, analysis and edits from this tab. Your original files and downloaded cards will stay on your device.</p><div class="actions">${btn('close', 'Cancel', '', 'outline small')}${btn('confirm', 'Clear session', 'trash', 'primary small')}</div>`,
    ],
    errors: [
      'Skipped files',
      `<p>These files could not be decoded or were unsupported. Try exporting them to JPEG with metadata.</p><ul>${errors
        .slice(0, 100)
        .map((e) => '<li>' + esc(e) + '</li>')
        .join('')}</ul>${errors.length > 100 ? '<p>Showing the first 100.</p>' : ''}`,
    ],
  }
  open(...content[k])
}
const tick = () => new Promise((ok) => setTimeout(ok, 0))
async function ingest(files, isDemo = false) {
  if (job || !files.length) return
  close()
  const batch = { stop: false }
  job = batch
  let added = [],
    skipped = []
  open(
    'Reading your frames',
    `<p id="status">Preparing your selection…</p><progress value="0" max="${files.length}"></progress><p class="note">Processing on this device. Cancel to keep the previous collection.</p>${btn('close', 'Cancel', '', 'outline small')}`,
    'progress',
  )
  try {
    for (const [i, file] of files.entries()) {
      if (batch.stop) break
      $('#status').textContent =
        count(i + 1) + ' of ' + count(files.length) + ' · ' + (isDemo ? 'Sample photo' : file.name)
      if (!isDemo && (!supported.test(file.name) || file.name.startsWith('._'))) skipped.push(file.name)
      else
        try {
          added.push(await read(file, ++serial, isDemo ? demoExif(i) : null))
        } catch {
          skipped.push(isDemo ? 'Example ' + (i + 1) : file.name)
        }
      if (batch.stop) break
      $('progress').value = i + 1
      if (i % 5 === 0) await tick()
    }
    if (batch.stop) {
      release(added)
      notify('Import cancelled')
      return
    }
    if (!added.length) {
      close()
      open(
        'No readable photos',
        '<p>Try camera originals in JPEG, HEIC, PNG, WebP or AVIF format. The previous collection is unchanged.</p><p class="note">' +
          count(skipped.length) +
          ' files skipped.</p>' +
          btn('files', 'Choose other photos', 'photo', 'primary small'),
      )
      return
    }
    if (isDemo || demo) {
      release(all)
      all = []
      errors = []
      coverId = null
    }
    drafts.clear()
    all = all.concat(added)
    errors = errors.concat(skipped)
    demo = isDemo
    page = 0
    year = 'all'
    term = ''
    limit = 60
    close()
    render()
    window.scrollTo(0, 0)
  } finally {
    job = null
  }
}
function startStory() {
  const rows = getRows(),
    s = stats(rows),
    list = pages(rows, s),
    cover = rows.find((r) => r.id === coverId) || rows[0]
  story = {
    rows,
    s,
    list,
    index: 0,
    pictures: initialImages(rows, cover, list, s),
    crops: list.map(() => 0.5),
    signature: '',
    dark: false,
    demo,
    version: 0,
    ...drafts.get(year),
  }
  open(
    'Photography Wrapped',
    `<div class="story-layout"><div class="story-panel">
 <div class="pager"></div>
 <div id="drawing"><canvas id="card" width="1080" height="1920" aria-label="Photography Wrapped card"></canvas></div>
 <div class="between strip">${round('prev', 'left', 'Previous card')}<span id="counter" class="mono"></span>${round('next', 'right', 'Next card')}</div>
 </div><div class="editor"><div class="eyebrow"><span class="spark"></span>1080 × 1920 &nbsp; / &nbsp; PNG</div>
 <h3 id="story-label"></h3>
 <label for="credit">Personal credit</label><input id="credit" type="text" maxlength="36" placeholder="Your name or handle">
 <div class="row style-options"><label for="dark">Dark paper</label><input role="switch" type="checkbox" id="dark"></div>
 <label for="picture">Photo on this card</label><select id="picture">${rows.map((r, i) => `<option value="${i}">${esc(r.name)}</option>`).join('')}</select>
 <label class="crop">Crop position<input type="range" min="0" max="100" id="crop" value="50"></label>
 <div class="exports">${btn('save-set', 'Save all cards · ZIP', 'down', 'primary')}${btn('save-one', 'Save this card', 'down', 'outline')}</div>
 <p class="note" id="exportStatus" role="status">No GPS or original metadata. Preview your pictures before sharing.</p>
 </div></div>`,
    'wrapped',
  )
  $('#credit').value = story.signature
  $('#dark').checked = story.dark
  refreshCard()
}
async function refreshCard() {
  clearTimeout(drawTimer)
  const current = story,
    ver = ++current.version
  const { list, index, rows, pictures } = current
  $('#story-label').textContent = list[index].label
  $('#counter').textContent = two(index + 1) + ' / ' + two(list.length)
  $('#picture').value = rows.indexOf(pictures[index])
  $('#crop').value = Math.round(current.crops[index] * 100)
  $('.pager').innerHTML = list
    .map(
      (s, i) =>
        `<button data-act="jump" data-id="${i}" title="${s.label}" aria-label="Go to ${s.label}" aria-pressed="${index === i}"></button>`,
    )
    .join('')
  const canvas = document.createElement('canvas')
  try {
    await makeCard({ ...current, canvas })
    if (story !== current || ver !== current.version) return
    $('#card').getContext('2d').drawImage(canvas, 0, 0)
  } catch {
    if (story === current)
      $('#exportStatus').textContent = 'Could not draw that frame. Select a different photo.'
  } finally {
    canvas.width = 1
    canvas.height = 1
  }
}
async function saveStory(allCards) {
  const current = story
  if (!current || current.busy) return
  current.busy = true
  const files = {},
    indices = allCards ? current.list.map((_, i) => i) : [current.index]
  const canvas = document.createElement('canvas')
  const disable = (value) =>
    modal
      .querySelectorAll('button:not([data-act=close]),input,select')
      .forEach((el) => (el.disabled = value))
  disable(true)
  try {
    for (const [k, index] of indices.entries()) {
      if (story !== current) return
      $('#exportStatus').textContent = 'Rendering ' + (k + 1) + ' of ' + indices.length + '…'
      await makeCard({ ...current, index, canvas })
      const blob = await toPng(canvas)
      if (story !== current) return
      const name = 'Exposure-' + two(index + 1) + '-' + current.list[index].kind + '.png'
      if (!allCards) download(name, blob)
      else files[name] = new Uint8Array(await blob.arrayBuffer())
    }
    if (story !== current) return
    if (allCards) download('Photography-Wrapped.zip', zipSync(files, { level: 0 }), 'application/zip')
    $('#exportStatus').textContent = 'Ready. Check your browser downloads.'
  } catch (err) {
    if (story === current) $('#exportStatus').textContent = 'Export failed. Try saving a single card.'
  } finally {
    canvas.width = 1
    canvas.height = 1
    current.busy = false
    if (story === current) disable(false)
  }
}
function go(by) {
  if (!story || story.busy) return
  story.index = (story.index + by + story.list.length) % story.list.length
  refreshCard()
}
async function enlarge(row) {
  const target = $('.detail-img')
  let img
  try {
    img = await decode(row.file)
    if (!target.isConnected) return
    const c = document.createElement('canvas'),
      scale = Math.min(1, 1440 / Math.max(row.w, row.h))
    c.width = Math.max(1, Math.round(row.w * scale))
    c.height = Math.max(1, Math.round(row.h * scale))
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    c.className = 'detail-img'
    c.setAttribute('aria-label', row.name)
    target.replaceWith(c)
  } catch {
    /* Leave the thumbnail visible if the source is no longer available. */
  } finally {
    img?.close?.()
  }
}
async function act(button) {
  const { act: a, id, value } = button.dataset
  if (job && a !== 'close') {
    notify('Finishing the current import')
    return
  }
  if (['privacy', 'credits', 'errors', 'clear', 'choose'].includes(a)) return info(a)
  switch (a) {
    case 'close':
      close()
      break
    case 'files':
    case 'folder':
      close()
      $('#' + a).click()
      break
    case 'home':
      if (all.length && !demo) info('clear')
      else reset()
      break
    case 'how':
      $('#how').scrollIntoView()
      break
    case 'offline':
      download('Exposure.html', pristine, 'text/html')
      if (modal.open) close()
      notify('Offline copy prepared without your photos')
      break
    case 'confirm':
      reset()
      break
    case 'demo':
      await ingest(frameUrls, true)
      break
    case 'sample': {
      const row = await read(frameUrls[id], ++serial, demoExif(Number(id)))
      if (all.length || modal.open) {
        release([row])
        break
      }
      openRow = { ...row, sample: true }
      open('Sample frame', detail(row, null, true), 'detail')
      $('.detail-img').src = frameUrls[id]
      break
    }
    case 'tab':
      page = Number(button.dataset.page ?? 1)
      render()
      if (!button.dataset.page) window.scrollTo(0, 0)
      break
    case 'detail':
      openRow = all.find((r) => r.id === Number(id))
      open(
        'Frame details',
        detail(openRow, getRows().find((r) => r.id === coverId) || getRows()[0]),
        'detail',
      )
      await enlarge(openRow)
      break
    case 'cover':
      drafts.delete(year)
      coverId = openRow.id
      close()
      render()
      notify('Cover selected')
      break
    case 'remove':
      drafts.clear()
      release([openRow])
      all = all.filter((r) => r !== openRow)
      close()
      if (!all.length) reset()
      else render()
      break
    case 'more':
      limit += 60
      results()
      break
    case 'color':
      try {
        await navigator.clipboard.writeText(value)
        button.title = 'Copied'
        button.querySelector('span').textContent = 'Copied'
        setTimeout(() => (button.querySelector('span').textContent = value), 1300)
      } catch {
        window.prompt('Copy this color', value)
      }
      break
    case 'story':
      startStory()
      break
    case 'next':
      go(1)
      break
    case 'prev':
      go(-1)
      break
    case 'jump':
      go(Number(id) - story.index)
      break
    case 'save-set':
      await saveStory(true)
      break
    case 'save-one':
      await saveStory(false)
      break
  }
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-act]')
  if (button)
    act(button).catch((err) => {
      console.error(err)
      notify('Unable to complete that action')
    })
  if (e.target === modal) {
    const a = modal.getBoundingClientRect()
    if (e.clientX < a.left || e.clientX > a.right || e.clientY < a.top || e.clientY > a.bottom) close()
  }
})
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  close()
})
document.addEventListener('change', (e) => {
  const t = e.target
  if (t.id === 'files' || t.id === 'folder') {
    const files = [...t.files]
    t.value = ''
    ingest(files)
  }
  if (t.id === 'year') {
    year = t.value
    term = ''
    limit = 60
    render()
  }
  if (t.id === 'sort') {
    sort = t.value
    results()
  }
  if (t.id === 'dark') {
    story.dark = t.checked
    refreshCard()
  }
  if (t.id === 'picture') {
    story.pictures[story.index] = story.rows[Number(t.value)]
    story.crops[story.index] = 0.5
    if (!story.index) {
      coverId = story.pictures[0].id
      render()
    }
    refreshCard()
  }
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') {
    term = e.target.value
    limit = 60
    results()
  }
  if (e.target.id === 'credit' || e.target.id === 'crop') {
    if (e.target.id === 'credit') story.signature = e.target.value
    else story.crops[story.index] = Number(e.target.value) / 100
    clearTimeout(drawTimer)
    drawTimer = setTimeout(refreshCard, 85)
  }
})
document.addEventListener('keydown', (e) => {
  if (!story || ['INPUT', 'SELECT'].includes(e.target.tagName)) return
  if (e.key === 'ArrowRight') go(1)
  if (e.key === 'ArrowLeft') go(-1)
})
let swipe
modal.addEventListener(
  'touchstart',
  (e) => {
    swipe = e.target.id === 'card' ? e.touches[0].clientX : null
  },
  { passive: true },
)
modal.addEventListener('touchend', (e) => {
  if (swipe !== null && story) {
    const d = e.changedTouches[0].clientX - swipe
    if (Math.abs(d) > 42) go(d < 0 ? 1 : -1)
  }
  swipe = null
})
window.addEventListener('dragover', (e) => {
  if ([...e.dataTransfer.types].includes('Files')) {
    e.preventDefault()
    if (!modal.open) $('#drop').hidden = false
  }
})
window.addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) $('#drop').hidden = true
})
window.addEventListener('drop', async (e) => {
  e.preventDefault()
  $('#drop').hidden = true
  if (modal.open || job) return
  const entries = Array.from(e.dataTransfer.items, (i) => i.webkitGetAsEntry?.()).filter(Boolean)
  const files = [...e.dataTransfer.files]
  if (entries.some((v) => v.isDirectory)) {
    try {
      const list = []
      for (const entry of entries) for await (const file of walk(entry)) list.push(file)
      await ingest(list)
    } catch {
      notify('Choose the folder with the folder picker instead.')
    }
  } else await ingest(files)
})
render()
// Only a fresh navigation can open the demo. Changing the hash cannot replace a live library.
if (location.hash === '#demo') ingest(frameUrls, true)
