// This variant is reserved for the heroine, not the shared female NPC model.
export const ASLI_MODEL_VARIANT = 'uploaded-asli';
export function asliVariant(name: string) {
  return name === 'Aslı' || name === 'Kara Sultan' ? ASLI_MODEL_VARIANT : undefined;
}
