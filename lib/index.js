import { createRequire } from 'node:module'
import { existsSync, realpathSync } from 'node:fs'
import { appendFile } from 'node:fs/promises'
import { join } from 'node:path'
import { decideRoute } from './route.js'

const schemaPackage = '@deepseek-ai/schemastery'

function loadSchema() {
  const local = createRequire(import.meta.url)
  const launcher = process.argv[1]
  const anchors = [
    // Linked plugin directories sit outside the host's node_modules.
    process.resourcesPath && join(process.resourcesPath, 'app.asar', 'dsh', 'package.json'),
    launcher && existsSync(launcher) && realpathSync(launcher),
  ]
  for (const requireFrom of [local, ...anchors.filter(Boolean).map(path => createRequire(path))]) {
    let resolved
    try {
      resolved = requireFrom.resolve(schemaPackage)
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error
      continue
    }
    const mod = requireFrom(resolved)
    return mod.default ?? mod
  }
  throw new Error(`Cannot resolve ${schemaPackage} from the plugin or the DSH runtime`)
}

const z = loadSchema()

export const name = 'auto-review-model'
export const inject = ['llm']

// Volatile fields are exposed through DSH Settings and persist through live edits.
export const Config = z.object({
  mode: z.union(['follow', 'dedicated']).description('Auto Review model routing').volatile(),
  provider: z.string().default('').description('Reviewer provider').volatile(),
  model: z.string().default('').description('Reviewer model').volatile(),
  reasoningEffort: z.string().default('').description('Reviewer reasoning effort').volatile(),
  enabled: z.boolean().default(true).volatile(), // Legacy profiles only.
})

export function apply(ctx, config) {
  const redirected = new WeakSet()
  const logger = ctx.logger
  const profileDir = ctx.get('profileContext')?.dir
  const usagePath = profileDir && join(profileDir, 'auto-review-usage.jsonl')

  async function recordUsage(record) {
    const line = JSON.stringify({ time: new Date().toISOString(), ...record })
    logger.info('Auto Review request %s', line)
    if (!usagePath) return
    try {
      await appendFile(usagePath, line + '\n', { encoding: 'utf8', mode: 0o600 })
    } catch (error) {
      logger.warn('Could not write Auto Review usage log (%s)', error.code ?? 'unknown error')
    }
  }

  ctx.on('llm/stream', (request, next) => {
    if (request?.purpose !== 'auto-review' || redirected.has(request)) return next()

    const decision = decideRoute({
      enabled: config.enabled,
      mode: config.mode.get(),
      provider: config.provider.get(),
      model: config.model.get(),
      reasoningEffort: config.reasoningEffort.get(),
    }, request)

    if (decision.kind === 'follow') return track(next, request, 'follow', recordUsage)
    if (decision.kind === 'invalid') {
      logger.warn('Auto Review dedicated route is incomplete')
      throw new Error('Auto Review requires a dedicated provider and model. Open the plugin settings to select a route.')
    }

    // The original waterfall terminal captures the frozen request. Re-enter
    // with the dedicated route so downstream middleware sees the new options.
    const options = decision.options
    redirected.add(options)
    return track(() => ctx.llm.stream(options), options, 'dedicated', recordUsage)
  }, { global: true, prepend: true })
}

// Observe the stream without consuming or changing any of the reviewer's chunks.
async function* track(start, request, mode, recordUsage) {
  let outcome = 'incomplete'
  let code
  let usage = null
  try {
    for await (const chunk of start()) {
      if (chunk.type === 'usage') {
        // Some adapters synthesize all-zero counters when usage is absent.
        if (Object.values(chunk.usage).some(value => value > 0)) usage = chunk.usage
      }
      if (chunk.type === 'finish') {
        outcome = chunk.reason.kind
        code = chunk.reason.failure?.code
      }
      yield chunk
    }
  } catch (error) {
    outcome = 'error'
    throw error
  } finally {
    await recordUsage({
      purpose: 'auto-review',
      mode,
      sessionId: request.sessionId,
      provider: request.provider,
      model: request.model,
      reasoningEffort: request.reasoningEffort,
      streamOutcome: outcome,
      code,
      usage,
    })
  }
}
