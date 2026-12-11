export function useLocalized() {
  return (value?: { en: string; zh: string; ru: string; es: string } | null) => value?.zh || ''
}
