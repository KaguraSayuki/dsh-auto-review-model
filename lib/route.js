// Resolve the policy once per request. Older profiles used enabled + provider/model.
export function normalizeConfig(config = {}) {
  const { mode, enabled, provider, model, reasoningEffort } = config ?? {}
  const route = {
    provider: provider?.trim() ?? '',
    model: model?.trim() ?? '',
    reasoningEffort: reasoningEffort?.trim() ?? '',
  }
  return {
    ...route,
    mode: mode ?? (enabled !== false && (route.provider || route.model) ? 'dedicated' : 'follow'),
  }
}

export function decideRoute(config, options) {
  if (options?.purpose !== 'auto-review') return { kind: 'pass' }

  const route = normalizeConfig(config)
  if (route.mode === 'follow') return { kind: 'follow' }
  if (!route.provider || !route.model) return { kind: 'invalid' }

  const redirected = { ...options, provider: route.provider, model: route.model }
  delete redirected.reasoningEffort
  if (route.reasoningEffort) redirected.reasoningEffort = route.reasoningEffort
  return { kind: 'route', options: Object.freeze(redirected) }
}
