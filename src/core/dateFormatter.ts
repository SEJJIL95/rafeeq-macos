const formatters = new Map<string, Intl.DateTimeFormat>();

export function dateFormatter(locale: string | undefined, options: Intl.DateTimeFormatOptions) {
  const key = JSON.stringify([locale, options]);
  const cached = formatters.get(key);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat(locale, options);
  if (formatters.size >= 32) formatters.delete(formatters.keys().next().value!);
  formatters.set(key, formatter);
  return formatter;
}

