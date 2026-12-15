#!/usr/bin/env node
// Chỉ thao tác với tài liệu cạnh tệp này. Không cần npm hoặc kết nối mạng.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const path = file => new URL(file, import.meta.url)
const read = file => readFileSync(path(file), 'utf8')
const {formatVersion, milestones, tasks} = JSON.parse(read('tasks.json'))
const hasText = value => typeof value === 'string' && value.trim().length > 0
const unique = keys => new Set(keys).size === keys.length
assert.equal(formatVersion, 1)
assert(milestones.length && unique(milestones.map(m => m.id)), 'Mốc trống hoặc lặp')
assert(tasks.length && unique(tasks.map(t => t.id)), 'ID trống hoặc lặp')
const index = new Map(tasks.map(t => [t.id, t]))
const stages = new Map(milestones.map(m => [m.id, m]))
for (const m of milestones) {
  assert([m.id, m.title, m.release, m.goal].every(hasText) && tasks.some(t => t.milestone === m.id), m.id)
}
for (const t of tasks) {
  const {id, dependsOn, status, acceptance, paths, evidence} = t
  assert(/^PL-\d{3}$/.test(id) && stages.has(t.milestone), id)
  assert(['proposed','todo','doing','blocked','done'].includes(status), id + ' sai trạng thái')
  assert(['P0','P1','P2'].includes(t.priority) && ['S','M','L'].includes(t.size), id)
  assert(hasText(t.title) && hasText(t.scope) && paths.length && paths.every(hasText), id)
  assert(acceptance.length >= 2 && acceptance.every(hasText), id + ' thiếu tiêu chí')
  assert(Array.isArray(dependsOn) && unique(dependsOn), id + ' lặp phụ thuộc')
  for (const dep of dependsOn) assert(index.has(dep), id + ' thiếu ' + dep)
  assert(Array.isArray(evidence) && evidence.every(hasText), id + ' sai bằng chứng')
  if (status === 'blocked') assert(hasText(t.blocker), id + ' thiếu lý do bị chặn')
  if (status === 'done') assert(evidence.length, id + ' thiếu bằng chứng')
}
const seen = new Set(), stack = new Set()
function visit(id) {
  if (seen.has(id)) return
  assert(!stack.has(id), 'Chu trình ' + [...stack, id].join(' → '))
  stack.add(id)
  index.get(id).dependsOn.forEach(visit)
  stack.delete(id)
  seen.add(id)
}
tasks.forEach(t => visit(t.id))
const waiting = t => t.dependsOn.filter(id => index.get(id).status !== 'done')
for (const t of tasks.filter(t => ['doing','done'].includes(t.status))) {
  assert.equal(waiting(t).length, 0, t.id + ' chưa đủ phụ thuộc')
}
const ready = tasks.filter(t => t.status === 'todo' && !waiting(t).length)
  .sort((a, b) => a.priority.localeCompare(b.priority) || a.id.localeCompare(b.id))
const doing = tasks.filter(t => t.status === 'doing')
const summary = t => t.id + ' · ' + t.title
function detail(t) {
  const m = stages.get(t.milestone)
  console.log([summary(t), [m.release, m.id, t.priority, t.size, t.status].join(' · '),
    'Còn chờ ' + (waiting(t).join(', ') || '—'), 'Tệp dự kiến ' + t.paths.join(', '),
    t.scope, ...t.acceptance.map(a => '- ' + a),
    ...(t.blocker ? ['Bị chặn bởi ' + t.blocker] : []), ...t.evidence].join('\n'))
}
function render() {
  const mono = s => '`' + s + '`'
  const lines = ['<!-- TASKS:START -->']
  for (const m of milestones) {
    lines.push('', '## ' + m.id + ' · ' + m.title + ' (' + m.release + ')', '', m.goal)
    for (const t of tasks.filter(t => t.milestone === m.id)) {
      lines.push('', '### ' + summary(t), '',
        '**' + t.priority + ' · ' + t.size + '**　Cần hoàn thành trước ' + (t.dependsOn.join(', ') || '—'),
        '', t.scope, '', '**Tệp dự kiến**　' + t.paths.map(mono).join(', '), '',
        ...t.acceptance.map(a => '- ' + a))
    }
  }
  return [...lines, '', '<!-- TASKS:END -->'].join('\n')
}
const arg = process.argv[2]
if (arg === '--check' || arg === '--render') {
  const name = 'PinLab-ROADMAP.md'
  const md = read(name)
  const pattern = /<!-- TASKS:START -->[\s\S]*?<!-- TASKS:END -->/g
  assert.equal(md.match(pattern)?.length, 1, 'Thiếu hoặc lặp khối công việc trong lộ trình')
  const fresh = md.replace(pattern, () => render())
  if (arg === '--render') writeFileSync(path(name), fresh)
  else assert(md.replaceAll('\r\n','\n') === fresh.replaceAll('\r\n','\n'), 'Cần chạy next.mjs --render để đồng bộ lộ trình')
  console.log('Hợp lệ · ' + milestones.length + ' nhóm · ' + tasks.length + ' việc · ' + ready.length + ' sẵn sàng')
} else if (arg) {
  const t = index.get(arg.toUpperCase())
  if (!t) { console.error('Dùng next.mjs [PL-001 | --check | --render]'); process.exitCode = 1 }
  else detail(t)
} else {
  console.log('Đã xong ' + tasks.filter(t => t.status === 'done').length + '/' + tasks.length)
  for (const t of tasks.filter(t => t.status === 'blocked')) console.log('Đang vướng ' + t.id + ' · ' + t.blocker)
  if (doing.length) console.log('Đang làm ' + doing.map(t => t.id).join(', '))
  console.log('Sẵn sàng ' + (ready.map(t => t.id).join(', ') || '—'))
  const first = doing[0] || ready[0]
  if (first) detail(first)
  else console.log('Xem các việc bị chặn hoặc các đề xuất chưa chọn trong tasks.json.')
}
