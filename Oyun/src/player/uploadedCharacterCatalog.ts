// User-supplied files in the exact requested order. Original bytes are retained.
export const uploadedCharacters = {
  kerem: {
    label: 'Kerem', url: '/models/kerem.glb', height: 1.8,
    bytes: 39136892, triangles: 968700,
    sha256: '02c334e2749fda4c5dfb6ee04b4e13796d7a5c879f7cbd250c6accbe2f0dc92e',
  },
  priest: {
    label: 'Keşiş', url: '/models/priest.glb', height: 1.8,
    bytes: 41540452, triangles: 1111810,
    sha256: '3aaa650e89b4b71aa71ccf3f8aa6b6b401ceb953bd409584c495842ce426623a',
  },
  hizir: {
    label: 'Hızır', url: '/models/hizir.glb', height: 1.85,
    bytes: 42487344, triangles: 1126690,
    sha256: 'b2f99883835eb67e023c3f660c1d8a8dcaca3d0fb6f1cddc7cb6767d33c639d8',
  },
  pasha: {
    label: 'Halep Paşası', url: '/models/halep-pasha.glb', height: 1.85,
    bytes: 49548532, triangles: 1307004,
    sha256: '027c2d3f1850c072beafd0e5149902d45b3d15caeda45dd135b72843564e9d18',
  },
  mother: {
    label: 'Aslı’nın annesi', url: '/models/asli-mother.glb', height: 1.7,
    bytes: 52159264, triangles: 1493538,
    sha256: '28aa4504019f3cc614b7132dccb10c6ed6bf995d04920719afc717ec2cff0afd',
  },
  dervish: {
    label: 'Derviş', url: '/models/dervish.glb', height: 1.85,
    bytes: 52639684, triangles: 1495330,
    sha256: 'acc2b30f7d4661dd1628e68ec9ec6c9b0a7fba439f702d25dbb31a0731d43854',
  },
  keremMother: {
    label: 'Kerem’in annesi', url: '/models/kerem-mother.glb', height: 1.72,
    bytes: 55610380, triangles: 1576896,
    sha256: '9e3b9844341233456145c8fdfba65339e11919cceca7dbfb5782988762bba494',
  },
  bard: {
    label: 'Âşık', url: '/models/bard.glb', height: 1.8,
    bytes: 62286280, triangles: 1793050,
    sha256: 'c553ac47aac086b5e27e728ef2f4b107a187141bc69e6cbc039db7f1b5da5625',
  },
  genericMan: {
    label: 'Erkek NPC', url: '/models/generic-man.glb', height: 1.78,
    bytes: 32007848, triangles: 787812,
    sha256: '1c228dc0f7dbe64f3f372a0166c697b90bbc64c0e59fc63fb1b2e4efee4ef42c',
  },
  villageGirl: {
    label: 'Köylü kız', url: '/models/village-girl.glb', height: 1.65,
    bytes: 32888552, triangles: 797600,
    sha256: '48084161b4f90377516ad72e33f3cf8bafa9c8ff7ba6aacd7acc4483e635c6dc',
  },
  hasene: {
    label: 'Hasene Hanım', url: '/models/hasene.glb', height: 1.72,
    bytes: 43271144, triangles: 1098670,
    sha256: '33b33ff6f0b64f8e730b915a90d78e15645e665b360cb321b848cc6d95a97630',
  },
} as const;
export type UploadedCharacterId = keyof typeof uploadedCharacters;
