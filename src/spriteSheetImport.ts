export function parseSpriteSheetGrid(
  sourceWidth: number,
  sourceHeight: number,
  columnsText: string,
  rowsText: string,
  maximumFrames = 256,
): { frameWidth: number; frameHeight: number; error?: string } {
  const columns = Number(columnsText);
  const rows = Number(rowsText);
  const invalid = (error: string) => ({ frameWidth: 0, frameHeight: 0, error });
  if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns < 1 || rows < 1) {
    return invalid("Columns and rows must be positive whole numbers.");
  }
  if (columns * rows > maximumFrames) {
    return invalid(`This backend supports at most ${maximumFrames.toLocaleString("en-US")} source frames per sheet. This is an import limit, not the number of used tiles in a package.`);
  }
  if (sourceWidth % columns !== 0 || sourceHeight % rows !== 0) {
    return invalid("Columns and rows must divide the PNG evenly.");
  }
  const frameWidth = sourceWidth / columns;
  const frameHeight = sourceHeight / rows;
  if (frameWidth > 168 || frameHeight > 144) {
    return invalid("Each sprite frame must fit inside 168x144.");
  }
  return { frameWidth, frameHeight };
}
