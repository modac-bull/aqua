type Size = { width: number; height: number }

export function fitScale(view: Size, object: Size): number {
  const sides = [view.width, view.height, object.width, object.height]
  if (sides.some(side => !Number.isFinite(side) || side <= 0)) return 0

  return Math.min(view.width / object.width, view.height / object.height)
}
