export function getFieldDescriptionId(
  id: string,
  description?: string,
  error?: string,
): string | undefined {
  const ids: string[] = [];

  if (description) {
    ids.push(`${id}-description`);
  }

  if (error) {
    ids.push(`${id}-error`);
  }

  return ids.length > 0 ? ids.join(' ') : undefined;
}
