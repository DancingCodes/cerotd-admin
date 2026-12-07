export type UploadedImage = {
  name: string
  avatar: { src: string }
}

export type ImageUploadValue = File | UploadedImage | null | undefined

export const ADMIN_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/avif'

export function uploadedImage(url: string): UploadedImage {
  return {
    name: url.split('/').pop() || 'image',
    avatar: { src: url }
  }
}

export function useAdminImageUpload() {
  const uploadingCover = ref(false)
  const uploadingImages = ref(false)

  async function uploadImage(file: File) {
    const body = new FormData()
    body.append('file', await compressUploadImage(file))
    const result = await apiFetch<{ url: string }>('/api/upload', {
      method: 'POST',
      body
    })
    return result.url
  }

  async function uploadCover(value: ImageUploadValue) {
    if (!value) return ''
    if (!(value instanceof File)) return value.avatar.src

    uploadingCover.value = true
    try {
      return await uploadImage(value)
    } finally {
      uploadingCover.value = false
    }
  }

  async function uploadImages(value: Array<File | UploadedImage> | null | undefined) {
    const entries = value || []
    const retained = entries
      .filter((item): item is UploadedImage => !(item instanceof File))
      .map(item => item.avatar.src)
    const files = entries.filter((item): item is File => item instanceof File)

    if (!files.length) return retained

    uploadingImages.value = true
    try {
      const uploaded: string[] = []
      for (const file of files) uploaded.push(await uploadImage(file))
      return [...retained, ...uploaded]
    } catch {
      return retained
    } finally {
      uploadingImages.value = false
    }
  }

  return { uploadingCover, uploadingImages, uploadCover, uploadImages }
}
