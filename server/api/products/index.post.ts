type CreateProductBody = {
  categorySlug?: string
  nameEn?: string
  nameZh?: string
  nameRu?: string
  nameEs?: string
  summaryEn?: string
  summaryZh?: string
  summaryRu?: string
  summaryEs?: string
  descriptionEn?: string
  descriptionZh?: string
  descriptionRu?: string
  descriptionEs?: string
  coverUrl?: string | null
  images?: string[]
  specsEn?: string[]
  specsZh?: string[]
  specsRu?: string[]
  specsEs?: string[]
  isPublished?: boolean
}

export default defineApiHandler(async (event) => {
  assertAdmin(event)
  const body = await readBody<CreateProductBody>(event)

  const nameEn = body.nameEn?.trim() || ''
  const nameZh = body.nameZh?.trim() || ''
  const nameRu = body.nameRu?.trim() || ''
  const nameEs = body.nameEs?.trim() || ''
  const categorySlug = body.categorySlug?.trim() || ''
  if (!nameEn || !nameZh || !nameRu || !nameEs) {
    throw createError({ statusCode: 500, statusMessage: '请填写四种语言的产品名称。' })
  }
  if (!categorySlug) {
    throw createError({ statusCode: 500, statusMessage: '请选择所属分类。' })
  }

  const categoryId = await resolveProductCategoryId(mysqlDb, categorySlug)

  const allocated = await allocateUniqueSlug(mysqlDb, 'products', nameEn, 'product')
  const slug = allocated.slug

  const images = Array.isArray(body.images) ? body.images.map((item) => String(item).trim()).filter(Boolean) : []
  const specsEn = Array.isArray(body.specsEn) ? body.specsEn.map((item) => String(item).trim()).filter(Boolean) : []
  const specsZh = Array.isArray(body.specsZh) ? body.specsZh.map((item) => String(item).trim()).filter(Boolean) : []
  const specsRu = Array.isArray(body.specsRu) ? body.specsRu.map((item) => String(item).trim()).filter(Boolean) : []
  const specsEs = Array.isArray(body.specsEs) ? body.specsEs.map((item) => String(item).trim()).filter(Boolean) : []
  const coverUrl = body.coverUrl ?? images[0] ?? null
  const isPublished = body.isPublished === false ? 0 : 1

  const inserted = await mysqlDb.execute(`INSERT INTO products (
        slug, category_id, name_en, name_zh, name_ru, name_es, summary_en, summary_zh, summary_ru, summary_es, description_en, description_zh, description_ru, description_es,
        cover_url, images_json, specs_en_json, specs_zh_json, specs_ru_json, specs_es_json, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [slug, categoryId, nameEn, nameZh, nameRu, nameEs, body.summaryEn?.trim() || '', body.summaryZh?.trim() || '', body.summaryRu?.trim() || '', body.summaryEs?.trim() || '', body.descriptionEn?.trim() || '', body.descriptionZh?.trim() || '', body.descriptionRu?.trim() || '', body.descriptionEs?.trim() || '', coverUrl, JSON.stringify(images), JSON.stringify(specsEn), JSON.stringify(specsZh), JSON.stringify(specsRu), JSON.stringify(specsEs), isPublished])

  if (!inserted) {
    throw createError({ statusCode: 500, statusMessage: '创建产品失败。' })
  }

  await finalizeFallbackSlug(mysqlDb, 'products', inserted.insertId, allocated.usedFallback, 'product')

  const row = await mysqlDb.one<ProductRow>(`${productSelectSql} WHERE p.id = ?`, [inserted.insertId])

  if (!row) {
    throw createError({ statusCode: 500, statusMessage: '读取新建产品失败。' })
  }

  return mapProduct(row)
})
