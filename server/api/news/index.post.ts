type CreateNewsBody = {
  category?: string
  titleEn?: string
  titleZh?: string
  titleRu?: string
  titleEs?: string
  bodyEn?: string
  bodyZh?: string
  bodyRu?: string
  bodyEs?: string
  coverUrl?: string | null
  images?: string[]
  isPublished?: boolean
  publishedAt?: string
}

export default defineApiHandler(async (event) => {
  assertAdmin(event)
  const body = await readBody<CreateNewsBody>(event)

  const titleEn = body.titleEn?.trim() || ''
  const titleZh = body.titleZh?.trim() || ''
  const titleRu = body.titleRu?.trim() || ''
  const titleEs = body.titleEs?.trim() || ''
  if (!titleEn || !titleZh || !titleRu || !titleEs) {
    throw createError({ statusCode: 500, statusMessage: '请填写四种语言的新闻标题。' })
  }

  let category = (body.category?.trim() || '').toLowerCase()
  if (!category) {
    const first = await mysqlDb.one<{ slug: string }>('SELECT slug FROM news_categories ORDER BY sort_order ASC, id ASC LIMIT 1')
    category = first?.slug || ''
  }
  const categoryRow = category ? await findNewsCategory(mysqlDb, category) : null
  if (!categoryRow) {
    throw createError({ statusCode: 500, statusMessage: '请先创建新闻分类。' })
  }

  const allocated = await allocateUniqueSlug(mysqlDb, 'news', titleEn, 'news')
  const slug = allocated.slug

  const isPublished = body.isPublished === true ? 1 : 0
  const publishedAt = body.publishedAt?.trim() || new Date().toISOString().slice(0, 19).replace('T', ' ')
  const images = Array.isArray(body.images) ? body.images.filter((url): url is string => typeof url === 'string' && url.trim().length > 0).map(url => url.trim()) : []
  const coverUrl = body.coverUrl?.trim() || null
  if (!coverUrl) {
    throw createError({ statusCode: 500, statusMessage: '请上传封面。' })
  }

  const inserted = await mysqlDb.execute(`INSERT INTO news (
        slug, category, title_en, title_zh, title_ru, title_es, body_en, body_zh, body_ru, body_es,
        cover_url, images_json, is_published, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [slug, category, titleEn, titleZh, titleRu, titleEs, body.bodyEn?.trim() || '', body.bodyZh?.trim() || '', body.bodyRu?.trim() || '', body.bodyEs?.trim() || '', coverUrl, JSON.stringify(images), isPublished, publishedAt])

  if (!inserted) {
    throw createError({ statusCode: 500, statusMessage: '创建新闻失败。' })
  }

  await finalizeFallbackSlug(mysqlDb, 'news', inserted.insertId, allocated.usedFallback, 'news')

  const row = await mysqlDb.one<NewsRow>('SELECT * FROM news WHERE id = ?', [inserted.insertId])
  if (!row) {
    throw createError({ statusCode: 500, statusMessage: '读取新建新闻失败。' })
  }

  return mapNews(row)
})
