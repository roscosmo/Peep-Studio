export function previewRevisionIsStale(projectRevision: number | null | undefined, previewRevision: number | null | undefined): boolean {
  return projectRevision !== null && projectRevision !== undefined
    && previewRevision !== null && previewRevision !== undefined
    && projectRevision !== previewRevision;
}
