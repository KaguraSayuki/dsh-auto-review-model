import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decideRoute } from '../lib/route.js'

const review = Object.freeze({
  provider: 'main-provider',
  model: 'main-model',
  purpose: 'auto-review',
  system: 'Review policy',
  messages: Object.freeze([]),
  sessionId: 'mock-session',
  signal: new AbortController().signal,
})

test('only auto-review is eligible for routing', () => {
  const config = { provider: 'reviewer', model: 'cheap-model' }
  for (const purpose of [undefined, 'chat', 'session-title']) {
    assert.deepEqual(decideRoute(config, { ...review, purpose }), { kind: 'pass' })
  }
})

test('retains the original review identity, content, and cancellation signal', () => {
  const decision = decideRoute({
    mode: 'dedicated',
    provider: ' reviewer ',
    model: 'cheap-model',
    reasoningEffort: ' low ',
  }, review)
  assert.deepEqual(decision.options, {
    ...review, provider: 'reviewer', model: 'cheap-model', reasoningEffort: 'low',
  })
  assert.equal(decision.options.signal, review.signal)
  assert.equal(decision.options.messages, review.messages)
  assert.ok(Object.isFrozen(decision.options))
})

test('dedicated route uses the reviewer model default by omitting inherited effort', () => {
  const decision = decideRoute({ provider: 'reviewer', model: 'cheap-model' }, { ...review, reasoningEffort: 'high' })
  assert.equal(decision.kind, 'route')
  assert.ok(!('reasoningEffort' in decision.options))
})

test('using follow mode keeps the original dispatch even if a dedicated pair is stored', () => {
  assert.deepEqual(decideRoute({ mode: 'follow', provider: 'p', model: 'm' }, review), { kind: 'follow' })
})

test('an incomplete dedicated route fails without dispatching on the main model', () => {
  assert.deepEqual(decideRoute({ mode: 'dedicated' }, review), { kind: 'invalid' })
  assert.deepEqual(decideRoute({ mode: 'dedicated', provider: 'p' }, review), { kind: 'invalid' })
})

test('older configs still honor enabled and existing route ids', () => {
  assert.deepEqual(decideRoute(undefined, review), { kind: 'follow' })
  assert.deepEqual(decideRoute({ enabled: false, provider: 'p', model: 'm' }, review), { kind: 'follow' })
  assert.equal(decideRoute({ enabled: true, provider: 'p', model: 'm' }, review).kind, 'route')
  assert.deepEqual(decideRoute({ provider: 'p' }, review), { kind: 'invalid' })
})
