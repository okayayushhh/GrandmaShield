'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const { macScan } = require('../engine/scan')
const { describe, textReport } = require('../engine/report')
const { summary } = require('../ui/rules')
const { createApp } = require('../server')

function launch(file, arg) {
  return execFileSync('/bin/sh', [path.resolve(__dirname, '..', file), arg], {
    cwd: '/',
    env: {
      ...process.env,
      GRANDMASHIELD_OFFLINE: '1',
      PATH: path.dirname(process.execPath) + ':' + process.env.PATH,
    },
    encoding: 'utf8',
    timeout: 20000,
  })
}

test('download launchers produce live reports from a different working directory', () => {
  const data = JSON.parse(launch('start.sh', '--json'))
  assert.equal(data.source, 'live')
  assert.equal(data.platform, process.platform)
  assert.equal(data.score, summary(data.checks).score)
  assert.equal(data.checks.length, data.passed + data.unverified + data.needsAttention)
  assert.equal(data.checks[0].id, process.platform === 'linux' ? 'firewall' : 'macwall')
  if (data.platform === 'darwin') assert.equal(data.checks.some(c => c.fix), false)
  const report = launch('Start.command', '--scan')
  assert.match(report, /Read-only scan/)
  assert.doesNotMatch(report, /DEMO|http:\/\/127\.0\.0\.1/)
})

test('unsupported Mac command output cannot count as a verified setting', async () => {
  const { checks } = await macScan(async () => 'unknown value')
  for (const c of checks.filter(c => !['macremote', 'machome'].includes(c.id))) {
    assert.equal(c.state, 'unknown')
    assert.ok(!c.fix)
  }
})
test('Mac update preferences and guest access have opposite recommendations', async () => {
  const { checks } = await macScan(async () => '1')
  const state = id => checks.find(c => c.id === id).state
  assert.equal(state('guest'), 'issue')
  assert.equal(state('macinstall'), 'pass')
  assert.equal(state('macupdate'), 'unknown')
})
test('no score is presented as a real number without any verified checks', () => {
  const report = describe({
    device: 'Test', time: 0,
    checks: [{ id: 'firewall', state: 'unknown', evidence: 'Unavailable' }],
  }, 'linux')
  assert.equal(report.score, null)
  assert.match(textReport(report), /Score unavailable/)
})
test('macOS server rejects write requests even with valid authentication', async t => {
  const { server, url } = createApp(
    async () => ({ checks: [{ id: 'home', state: 'issue', fix: true }] }),
    () => assert.fail('A Mac scan must be read-only'), 'darwin',
  )
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => { server.close(); server.closeAllConnections() })
  const { origin, hash } = new URL(url())
  const headers = { 'X-Shield-Key': hash.split('-')[1], Origin: origin }
  const request = route => fetch(origin + route, { method: 'POST', headers })
  assert.equal((await request('/fix/home')).status, 403)
  const report = await (await request('/scan')).json()
  assert.equal(report.platform, 'darwin')
  assert.equal(report.source, 'live')
})
