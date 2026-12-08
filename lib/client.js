window.__ModuleLoader__.load({
  id: '@local/dsh-auto-review-model',
  factory(require) {
    const { createElement: h, useEffect, useId, useRef, useState, useSyncExternalStore } = require('react')
    const { Button, IconChevronDownOutlineRegular, Menu, MenuItemButton, Modal, SegmentedControl, SettingsForm } =
      require('@deepseek-ai/dsh-client-ui-primitives')
    const { createSnapshotStore } = require('@deepseek-ai/dsh-client-store')
    const packageName = '@local/dsh-auto-review-model'
    const namespace = 'auto-review-model'
    const en = {
      title: 'Auto Review model',
      follow: 'Follow conversation',
      dedicated: 'Use a dedicated model',
      provider: 'Reviewer provider',
      route: 'Reviewer model',
      chooseProvider: 'Choose a provider',
      close: 'Close',
      scope: 'This setting applies to Auto Review in all conversations in this profile.',
      effort: 'Reasoning effort',
      defaultEffort: 'Model default',
      choose: 'Choose a model',
      unavailableRoute: 'Unavailable',
      loading: 'Loading models…',
      catalogError: 'Could not load the model directory.',
      catalogPartial: 'Some provider catalogs are unavailable.',
      refresh: 'Reload models',
      saving: 'Saving…',
      save: 'Save',
      saveFailed: 'Settings could not be saved. Reload the current settings and try again.',
      unavailable: 'The plugin configuration is unavailable.',
      readOnly: 'The plugin configuration is read-only.',
    }
    const zh = {
      title: 'Auto Review 模型',
      follow: '跟随会话',
      dedicated: '使用独立模型',
      provider: '审查供应商',
      route: '审查模型',
      chooseProvider: '选择供应商',
      close: '关闭',
      scope: '此设置适用于当前配置下所有对话的 Auto Review。',
      effort: '推理强度',
      defaultEffort: '模型默认值',
      choose: '选择模型',
      unavailableRoute: '不可用',
      loading: '正在加载模型…',
      catalogError: '无法加载模型目录。',
      catalogPartial: '部分供应商的模型目录不可用。',
      refresh: '重新加载模型',
      saving: '正在保存…',
      save: '保存',
      saveFailed: '保存失败。请重新读取当前设置后再试。',
      unavailable: '插件配置不可用。',
      readOnly: '插件配置为只读。',
    }

    const effective = value => {
      const { mode, provider = '', model = '', reasoningEffort = '', enabled = true } = value ?? {}
      return { mode: mode ?? (enabled && (provider || model) ? 'dedicated' : 'follow'), provider, model, reasoningEffort }
    }

    function ModelField({ label, value, change, disabled, items, placeholder, unavailable }) {
      const labelId = useId()
      const valueId = useId()
      const trigger = useRef(null)
      const [open, setOpen] = useState(false)
      const shown = open && !disabled
      const selected = items.find(item => item.id === value)
      const valueLabel = selected?.label ?? (value ? `${value} · ${unavailable}` : placeholder)

      return h('p', null,
        h('span', { id: labelId }, label), ' ',
        h(Menu, {
          open: shown,
          onClose: () => setOpen(false),
          items,
          selectedId: value,
          onSelect: id => {
            setOpen(false)
            trigger.current?.focus({ preventScroll: true })
            if (id !== value) change(id)
          },
          portal: true,
          autoFocus: true,
          minWidthFromAnchor: true,
          anchor: h(Button, {
            ref: trigger,
            type: 'button',
            variant: 'outline',
            disabled,
            'aria-haspopup': 'menu',
            'aria-expanded': shown,
            'aria-labelledby': `${labelId} ${valueId}`,
            onClick: () => setOpen(value => !value),
          }, h('span', { id: valueId }, valueLabel), h(IconChevronDownOutlineRegular, { size: 14, 'aria-hidden': true })),
        }),
      )
    }

    function ConfigPage({ t, form, loadCatalog, onSaved }) {
      const modeId = useId()
      const state = useSyncExternalStore(form.subscribe.bind(form), form.getSnapshot.bind(form))
      const [draft, setDraft] = useState(null)
      const [pending, setPending] = useState(false)
      const [failed, setFailed] = useState(false)
      const [catalog, setCatalog] = useState(null)
      const [catalogError, setCatalogError] = useState(false)
      const [refresh, setRefresh] = useState(0)
      const current = draft ?? effective(state.value)
      const dedicated = current.mode === 'dedicated'

      useEffect(() => {
        if (!dedicated) return
        let active = true
        setCatalog(null)
        setCatalogError(false)
        loadCatalog().then(value => {
          if (active) setCatalog(value)
        }).catch(() => {
          if (active) setCatalogError(true)
        })
        return () => { active = false }
      }, [dedicated, loadCatalog, refresh])

      const groups = catalog?.groups ?? []
      const provider = groups.find(group => group.id === current.provider)
      const picked = provider?.models.find(model => model.id === current.model)
      const efforts = picked?.reasoning?.efforts ?? []
      const knownEffort = !current.reasoningEffort || efforts.some(effort => effort.id === current.reasoningEffort)
      const editable = state.writable && !pending
      const edit = fields => {
        setFailed(false)
        setDraft({ ...current, revision: draft ? draft.revision : state.revision, ...fields })
      }
      const invalid = dedicated && (!picked || !knownEffort)

      async function save() {
        if (!editable || !draft || invalid) return
        setPending(true)
        setFailed(false)
        const fields = dedicated ? ['mode', 'provider', 'model', 'reasoningEffort'] : ['mode']
        try {
          const accepted = await form.mutate(fields.map(key => ({
            op: 'set', path: [key], value: draft[key],
          })), draft.revision)
          if (accepted) {
            setDraft(null)
            onSaved?.()
          } else setFailed(true)
        } catch {
          setFailed(true)
        } finally {
          setPending(false)
        }
      }

      if (state.status === 'loading') return null

      const labels = Object.fromEntries(
        ['unavailable', 'readOnly', 'saveFailed', 'save', 'saving'].map(key => [key, t(key)]),
      )
      return h(SettingsForm, {
        labels,
        state: { available: state.status === 'ready', writable: state.writable, dirty: draft !== null, invalid, saving: pending, failed },
        onSave: save,
        onDiscard: () => { setDraft(null); setFailed(false) },
      },
      h(SegmentedControl, {
        id: modeId,
        label: t('title'),
        value: current.mode,
        disabled: !editable,
        options: [
          { value: 'follow', label: t('follow') },
          { value: 'dedicated', label: t('dedicated') },
        ],
        onChange: mode => edit({ mode }),
      }),
      dedicated && h(ModelField, {
        label: t('provider'), value: current.provider,
        change: provider => edit({ provider, model: '', reasoningEffort: '' }),
        disabled: !editable || !catalog || groups.length === 0,
        items: groups.map(group => ({ id: group.id, label: group.name })),
        placeholder: t('chooseProvider'), unavailable: t('unavailableRoute'),
      }),
      dedicated && h(ModelField, {
        label: t('route'), value: current.model,
        change: model => edit({ model, reasoningEffort: '' }),
        disabled: !editable || !provider?.models.length,
        items: (provider?.models ?? []).map(model => ({ id: model.id, label: model.name })),
        placeholder: t('choose'), unavailable: t('unavailableRoute'),
      }),
      dedicated && picked && (efforts.length > 0 || current.reasoningEffort) && h(ModelField, {
        label: t('effort'),
        value: current.reasoningEffort,
        change: reasoningEffort => edit({ reasoningEffort }),
        disabled: !editable,
        items: [{ id: '', label: t('defaultEffort') }, ...efforts.map(effort => ({ id: effort.id, label: effort.name }))],
        unavailable: t('unavailableRoute'),
      }),
      dedicated && !catalog && !catalogError && h('p', { role: 'status' }, t('loading')),
      dedicated && (catalogError || catalog?.failures?.length > 0) &&
        h('p', { role: 'status' }, t(catalogError ? 'catalogError' : 'catalogPartial'), ' ',
          h(Button, { onClick: () => setRefresh(value => value + 1) }, t('refresh'))),
      )
    }

    function ReviewMenuItem({ t, form, locked, dismiss, openEditor }) {
      const state = useSyncExternalStore(form.subscribe.bind(form), form.getSnapshot.bind(form))
      if (state.status !== 'ready') return null
      const route = effective(state.value)
      const value = route.mode === 'follow' ? t('follow')
        : [route.provider, route.model].filter(Boolean).join(' / ') || t('choose')
      return h(MenuItemButton, {
        disabled: locked || !state.writable,
        onSelect: () => { dismiss(); openEditor() },
      }, `${t('title')} · ${value}`)
    }

    function ReviewEditor({ t, store, form, loadCatalog }) {
      const open = useSyncExternalStore(store.subscribe, store.getSnapshot)
      const close = () => store.set(false)
      return open && h(Modal, {
        open,
        title: t('title'),
        description: t('scope'),
        closeLabel: t('close'),
        onClose: close,
      }, h(ConfigPage, { t, form, loadCatalog, onSaved: close }))
    }

    return {
      inject: ['slots', 'locale', 'configForms', 'remote', 'remote.session'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(namespace, { en, zh }))
        const form = ctx.configForms.get(namespace)
        const loadCatalog = async () => {
          const result = await ctx.remote.session.modelCatalog()
          if (!result.ok) throw new Error(result.error.message)
          return result.value
        }
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: packageName,
          locale: namespace,
        }, props => h(ConfigPage, { ...props, form, loadCatalog })))

        // Like DSH's Agent Team menu, open an independent shell overlay so both
        // the stock menu and skin replacements can close their own popover.
        ctx.slots.inject('shell.overlay', function* () {
          const store = createSnapshotStore(false)
          yield () => { store.set(false) }
          yield ctx.slots.register({
            name: 'shell.overlay',
            id: namespace,
            locale: namespace,
          }, props => h(ReviewEditor, { ...props, store, form, loadCatalog }))
          yield ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({
            name: 'conversation.input.model.options',
            id: namespace,
            locale: namespace,
          }, props => h(ReviewMenuItem, { ...props, form, openEditor: () => store.set(true) })))
        })
      },
    }
  },
})
