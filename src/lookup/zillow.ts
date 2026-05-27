export function zillowSearchUrl(address: string | undefined): string | undefined {
  if (!address?.trim()) return undefined;
  return `https://www.zillow.com/homes/${encodeURIComponent(address.trim())}_rb/`;
}
