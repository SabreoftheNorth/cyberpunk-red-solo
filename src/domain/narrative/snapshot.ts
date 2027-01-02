// Drafts and charts contain only plain value data. Detach inputs without freezing caller objects.
export function snapshot<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return Object.freeze(value.map(snapshot)) as T;
  return Object.freeze(
    Object.fromEntries(Object.entries(value).map(([k, v]) => [k, snapshot(v)])),
  ) as T;
}
