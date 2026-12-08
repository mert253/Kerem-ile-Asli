export function compactGraphics() {
  return typeof navigator !== 'undefined' &&
    (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
      (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches));
}
export function gameplayModel(name: string) {
  return `${import.meta.env.BASE_URL}models/${compactGraphics() ? 'mobile' : 'playable'}/${name.split('/').pop()}`;
}
