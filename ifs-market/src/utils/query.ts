export function queryString<T extends object>(query: T): string {
  return Object.entries(query)
    .filter(([, value]) => value !== '' && value != null)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&')
}
