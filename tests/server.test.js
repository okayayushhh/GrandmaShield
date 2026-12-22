'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createApp } = require('../server')

async function setup(t, scan, apply) {
  const { url, server } = createApp(scan, apply, 'linux')
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  t.after(() => {
    server.close()
    server.closeAllConnections()
  })
  const { origin, hash } = new URL(url())
  const headers = { 'X-Shield-Key': hash.split('-')[1], Origin: origin }
  return (path, overrides = {}, method = 'POST') =>
    fetch(origin + path, { method, headers: { ...headers, ...overrides } })
}
test('API rejects stale keys, cross-origin requests and unsupported actions', async (t) => {
  const request = await setup(
    t,
    async () => ({ checks: [] }),
    () => assert.fail(),
  )
  assert.equal((await request('/scan', { 'X-Shield-Key': 'stale' })).status, 403)
  assert.equal((await request('/scan', { Origin: 'https://example.org' })).status, 403)
  assert.equal((await request('/fix/updates')).status, 404)
  assert.equal((await request('/fix/keys')).status, 409)
  assert.equal((await request('/scan')).status, 200)
  assert.equal((await request('/server.js', {}, 'GET')).status, 403)
  assert.equal((await request('/', {}, 'GET')).status, 200)
})
test('a fix must be available and pass the second scan', async (t) => {
  let state = 'issue',
    count = 0
  const request = await setup(
    t,
    async () => ({ checks: [{ id: 'home', state, fix: true }] }),
    async (id) => {
      assert.equal(id, 'home')
      if (++count === 2) state = 'pass'
    },
  )
  assert.equal((await request('/fix/home')).status, 422)
  const res = await request('/fix/home')
  assert.equal(res.status, 200)
  assert.equal((await res.json()).checks[0].state, 'pass')
  assert.equal((await request('/fix/home')).status, 409)
  assert.equal(count, 2)
})
