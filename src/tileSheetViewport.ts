const scales = [.125, .25, .5, .75, 1, 2, 3, 4, 5, 6, 7, 8];
export function tileSheetZoomStep(scale: number, direction: number) {
  return direction > 0 ? scales.find(value => value > scale + .0001) ?? 8
    : [...scales].reverse().find(value => value < scale - .0001) ?? .125;
}
export function tileSheetZoomScroll(left: number, top: number, x: number, y: number, scale: number, next: number) {
  return { left: Math.max(0, (left + x) * next / scale - x), top: Math.max(0, (top + y) * next / scale - y) };
}
