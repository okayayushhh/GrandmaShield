'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const os = require('node:os')
const path = require('node:path')
const fs = require('node:fs/promises')
const { demo, summary, rules } = require('../ui/rules')
const { restrictDirectory, secureLock, apply } = require('../engine/harden')
const { folderStatus, linuxScan, macScan } = require('../engine/scan')

test('demo has twelve checks, three issues and reproducible improvements', () => {
  const fixes = ['firewall', 'updates', 'lock']
  assert.equal(demo().checks.length, 12)
  assert.deepEqual(
    summary(demo().checks).issues.map((c) => c.id),
    fixes,
  )
  assert.deepEqual(
    [0, 1, 2, 3].map((n) => summary(demo(fixes.slice(0, n)).checks).score),
    [78, 88, 95, 100],
  )
})
test('unknown evidence never earns or loses points', () => {
  const unknown = { id: 'firewall', state: 'unknown' }
  assert.equal(summary([unknown]).score, null)
  assert.equal(summary([unknown, { id: 'home', state: 'pass' }]).score, 100)
  assert.equal(
    summary([unknown, { id: 'home', state: 'pass' }, { id: 'accounts', state: 'issue' }]).score,
    40,
  )
})
test('no automatic action for a system-wide control', async () => {
  await assert.rejects(apply('updates'))
  await assert.rejects(apply('firewall'))
})
test(
  'folder fix removes only group and other permissions, rejects links and wrong owner',
  { skip: process.getuid() === 0 },
  async (t) => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'gs-test-'))
    t.after(() => fs.rm(tmp, { recursive: true, force: true }))
    const dir = path.join(tmp, 'owned'),
      link = path.join(tmp, 'linked'),
      uid = process.getuid()
    await fs.mkdir(dir)
    await fs.chmod(dir, 0o755)
    await fs.symlink(dir, link)
    const child = path.join(dir, 'child')
    await fs.writeFile(child, 'test')
    const before = await fs.stat(child)
    assert.equal((await folderStatus(link, uid)).state, 'unknown')
    assert.equal((await folderStatus(dir, uid)).fix, true)
    await assert.rejects(restrictDirectory(link, uid))
    await assert.rejects(restrictDirectory(dir, uid + 1))
    assert.equal((await fs.stat(dir)).mode & 0o777, 0o755)
    await restrictDirectory(dir, uid)
    assert.equal((await folderStatus(dir, uid)).state, 'pass')
    assert.equal((await fs.stat(dir)).mode & 0o777, 0o700)
    assert.equal((await fs.stat(child)).mode, before.mode)
    await fs.chmod(dir, 0o500)
    await assert.rejects(restrictDirectory(dir, uid))
    await fs.chmod(dir, 0o700)
  },
)
function fakeDesktop(initial, failAt) {
  const values = [...initial]
  return {
    values,
    read: async () => [...values],
    change: async (verb, i, value) => {
      assert.equal(verb, 'set')
      if (i === failAt) return null
      values[i] = value
      return ''
    },
  }
}
test('screen lock preserves an existing shorter delay', async () => {
  const d = fakeDesktop(['false', '90', '60'])
  await secureLock(d.read, d.change)
  assert.deepEqual(d.values, ['true', '0', '60'])
})
test('screen lock enables idle timeout if it was disabled', async () => {
  const d = fakeDesktop(['true', '0', '0'])
  await secureLock(d.read, d.change)
  assert.deepEqual(d.values, ['true', '0', '300'])
})
test('failed screen lock change rolls back earlier writes', async () => {
  const original = ['false', '90', '0'],
    d = fakeDesktop(original, 2)
  await assert.rejects(secureLock(d.read, d.change))
  assert.deepEqual(d.values, original)
})
test('read-only scan of the current OS has known checks and only permitted fixes', async () => {
  const mac = process.platform === 'darwin'
  const { checks } = await (mac ? macScan() : linuxScan())
  assert.ok(mac ? checks.length === 10 : checks.length >= 12)
  assert.equal(new Set(checks.map((c) => c.id)).size, checks.length)
  for (const c of checks) {
    assert.ok(Object.hasOwn(rules, c.id))
    assert.ok(['unknown', 'pass', 'issue'].includes(c.state))
    assert.ok(c.evidence)
    if (c.fix) assert.ok(!mac && ['home', 'keys', 'lock'].includes(c.id) && c.state === 'issue')
  }
})
