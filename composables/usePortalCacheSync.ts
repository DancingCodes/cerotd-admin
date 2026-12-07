type PortalCacheMode = 'data' | 'assets'

export function usePortalCacheSync() {
  const syncing = useState<PortalCacheMode | null>('portal-cache-syncing', () => null)

  async function syncPortal(mode: PortalCacheMode) {
    if (syncing.value) return

    const labels = {
      data: { confirm: '确定刷新产品、新闻列表和新闻分类缓存，并重新预热相关数据吗？', success: '数据缓存已刷新' },
      assets: { confirm: '确定清空全站 CDN 缓存，并预热首页资源、产品、新闻列表和新闻分类数据吗？刷新后部分资源首次访问可能需要回源。', success: '全站资源缓存已刷新' }
    } satisfies Record<PortalCacheMode, { confirm: string; success: string }>

    if (!window.confirm(labels[mode].confirm)) return
    syncing.value = mode

    try {
      const result = await apiFetch<{ refreshed: number; preheated: number; failedUrls: string[] }>('/api/admin/portal-cache', {
        method: 'POST',
        body: { mode }
      })
      useToast().add({
        title: result.failedUrls.length ? '部分 URL 预热失败' : labels[mode].success,
        description: mode === 'assets'
          ? `已刷新全站缓存，${result.preheated} 个 URL 预热完成，${result.failedUrls.length} 个失败。`
          : `已刷新 ${result.refreshed} 项缓存范围，${result.preheated} 个 URL 预热完成，${result.failedUrls.length} 个失败。`,
        color: result.failedUrls.length ? 'warning' : 'success'
      })
    } catch {
      // apiFetch displays the request error in a toast.
    } finally {
      syncing.value = null
    }
  }

  return { syncing, syncPortal }
}
