type UpdateProductBody = {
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
  const currentSlug = getRouterParam(event, 'slug')
  if (!currentSlug) {
    throw createError({ statusCode: 500, statusMessage: '产品标识不能为空。' })
  }

  const current = await mysqlDb.one<ProductRow>(`${productSelectSql} WHERE p.slug = ?`, [currentSlug])

  if (!current) {
    throw createError({ statusCode: 500, statusMessage: '未找到产品。' })
  }

  const body = await readBody<UpdateProductBody>(event)
  const nameEn = body.nameEn?.trim() ?? current.name_en
  const nameZh = body.nameZh?.trim() ?? current.name_zh
  const nameRu = body.nameRu?.trim() ?? current.name_ru
  const nameEs = body.nameEs?.trim() ?? current.name_es
  const summaryEn = body.summaryEn?.trim() ?? current.summary_en
  const summaryZh = body.summaryZh?.trim() ?? current.summary_zh
  const summaryRu = body.summaryRu?.trim() ?? current.summary_ru
  const summaryEs = body.summaryEs?.trim() ?? current.summary_es
  const descriptionEn = body.descriptionEn?.trim() ?? current.description_en
  const descriptionZh = body.descriptionZh?.trim() ?? current.description_zh
  const descriptionRu = body.descriptionRu?.trim() ?? current.description_ru
  const descriptionEs = body.descriptionEs?.trim() ?? current.description_es
  const isPublished =
    body.isPublished === undefined ? current.is_published : body.isPublished ? 1 : 0

  let categoryId = current.category_id
  if (body.categorySlug?.trim()) {
    categoryId = await resolveProductCategoryId(mysqlDb, body.categorySlug.trim())
  }

  const images =
    body.images === undefined
      ? parseJsonArray(current.images_json)
      : body.images.map((item) => String(item).trim()).filter(Boolean)
  const specsEn =
    body.specsEn === undefined
      ? parseJsonArray(current.specs_en_json)
      : body.specsEn.map((item) => String(item).trim()).filter(Boolean)
  const specsZh =
    body.specsZh === undefined
      ? parseJsonArray(current.specs_zh_json)
      : body.specsZh.map((item) => String(item).trim()).filter(Boolean)
  const specsRu = body.specsRu === undefined ? parseJsonArray(current.specs_ru_json) : body.specsRu.map((item) => String(item).trim()).filter(Boolean)
  const specsEs = body.specsEs === undefined ? parseJsonArray(current.specs_es_json) : body.specsEs.map((item) => String(item).trim()).filter(Boolean)
  const coverUrl =
    body.coverUrl === undefined ? current.cover_url || images[0] || null : body.coverUrl || images[0] || null

  if (!nameEn || !nameZh || !nameRu || !nameEs) {
    throw createError({ statusCode: 500, statusMessage: '请填写四种语言的产品名称。' })
  }

  await mysqlDb.execute(`UPDATE products
       SET category_id = ?, name_en = ?, name_zh = ?, name_ru = ?, name_es = ?, summary_en = ?, summary_zh = ?, summary_ru = ?, summary_es = ?,
           description_en = ?, description_zh = ?, description_ru = ?, description_es = ?, cover_url = ?, images_json = ?, specs_en_json = ?,
           specs_zh_json = ?, specs_ru_json = ?, specs_es_json = ?, is_published = ?, updated_at = UTC_TIMESTAMP()
       WHERE id = ?`, [categoryId, nameEn, nameZh, nameRu, nameEs, summaryEn, summaryZh, summaryRu, summaryEs, descriptionEn, descriptionZh, descriptionRu, descriptionEs, coverUrl, JSON.stringify(images), JSON.stringify(specsEn), JSON.stringify(specsZh), JSON.stringify(specsRu), JSON.stringify(specsEs), isPublished, current.id])

  const updated = await mysqlDb.one<ProductRow>(`${productSelectSql} WHERE p.id = ?`, [current.id])

  if (!updated) {
    throw createError({ statusCode: 500, statusMessage: '更新产品失败。' })
  }

  return mapProduct(updated)
})
