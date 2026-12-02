/** Studio labels never replace asset identities in authored references. */
export function mapDisplayName(assetId: string, names?: Record<string, string>): string {
  return names?.[assetId]?.trim() || assetId;
}
