export type RackCategory = 'man' | 'woman';

export type GarmentSilhouette =
  | 'tee'
  | 'harness-tee'
  | 'hoodie'
  | 'zip-hoodie'
  | 'track-jacket'
  | 'long-hoodie'
  | 'cropped-top'
  | 'cardigan';

export type GarmentPattern =
  | 'charcoal-fleece'
  | 'pink-stripe'
  | 'chrome-track'
  | 'burgundy-piped'
  | 'white-harness'
  | 'flame-zip'
  | 'halftone-acid'
  | 'oat-stitch'
  | 'ice-raglan'
  | 'sage-archive'
  | 'silver-mesh'
  | 'cherry-velour'
  | 'cyber-butterfly'
  | 'plum-rib'
  | 'acid-lime-crop'
  | 'onyx-moto'
  | 'pearl-organza'
  | 'cobalt-track'
  | 'rose-corset'
  | 'graphite-mono';

export interface GarmentItem {
  id: string;
  name: string;
  category: RackCategory;
  silhouette: GarmentSilhouette;
  pattern: GarmentPattern;
  price: number;
  era: string;
  condition: string;
  material: string;
  sizes: string[];
  description: string;
  baseColor: string;
  accentColor: string;
  metalness?: number;
  roughness?: number;
  sleeveColor?: string;
}

export const MAN_GARMENTS: GarmentItem[] = [
  {
    id: 'man-01',
    name: 'ASHE FLEECE HOODIE',
    category: 'man',
    silhouette: 'hoodie',
    pattern: 'charcoal-fleece',
    price: 245,
    era: '2003 Archive',
    condition: 'Re-worn · Grade A',
    material: '480gsm Washed Loopback Cotton',
    sizes: ['S', 'M', 'L', 'XL'],
    description:
      'Boxy drop-shoulder fleece hoodie in sun-faded charcoal with raw double-stitched raglan seams and tonal ribbed cuffs.',
    baseColor: '#45484d',
    accentColor: '#25272b',
    roughness: 0.88,
  },
  {
    id: 'man-02',
    name: 'KIMI VELOUR ZIP',
    category: 'man',
    silhouette: 'zip-hoodie',
    pattern: 'pink-stripe',
    price: 310,
    era: '2002 Tokyo Drop',
    condition: 'Rare 1/1 · Mint',
    material: 'Plush Cotton-Poly Velour',
    sizes: ['S', 'M', 'L'],
    description:
      'Signature early-2000s candy-pink and milk-white horizontal striped velour zip hoodie with oversized silver ring pull.',
    baseColor: '#f388ba',
    accentColor: '#f6f4f7',
    roughness: 0.72,
  },
  {
    id: 'man-03',
    name: 'CHROME TRACK JACKET',
    category: 'man',
    silhouette: 'track-jacket',
    pattern: 'chrome-track',
    price: 340,
    era: '2001 Milano',
    condition: 'Re-worn · Grade A+',
    material: 'Coated Technical Nylon Ripstop',
    sizes: ['M', 'L'],
    description:
      'Liquid-silver coated nylon track shell trimmed with black and crimson athletic piping along the sleeves and stand collar.',
    baseColor: '#d0d5db',
    accentColor: '#1b1d22',
    sleeveColor: '#c7ccd4',
    metalness: 0.35,
    roughness: 0.34,
  },
  {
    id: 'man-04',
    name: 'PIPED JERSEY TEE',
    category: 'man',
    silhouette: 'tee',
    pattern: 'burgundy-piped',
    price: 185,
    era: '2004 Archive',
    condition: 'Re-worn · Grade A',
    material: 'Compact Sports Interlock',
    sizes: ['S', 'M', 'L'],
    description:
      'Deep oxblood technical jersey sculpted with sweeping ivory reflective piping curves across the torso and shoulders.',
    baseColor: '#5c1824',
    accentColor: '#ebe7e4',
    roughness: 0.65,
  },
  {
    id: 'man-05',
    name: 'HARNESS TEE',
    category: 'man',
    silhouette: 'harness-tee',
    pattern: 'white-harness',
    price: 380,
    era: '2k27 Curated Piece',
    condition: 'Rare 1/1 · Deadstock',
    material: 'Heavyweight Combed Jersey & Satin Webbing',
    sizes: ['S', 'M', 'L'],
    description:
      'Architectural chalk-white boxy tee layered with an integrated crimson-red asymmetrical chest harness and trailing webbing straps.',
    baseColor: '#f2f3f5',
    accentColor: '#c41624',
    roughness: 0.78,
  },
  {
    id: 'man-06',
    name: 'FLAME ARCHIVE ZIP',
    category: 'man',
    silhouette: 'zip-hoodie',
    pattern: 'flame-zip',
    price: 360,
    era: '2001 Osaka Drop',
    condition: 'Rare · Grade A',
    material: '520gsm Heavy Brushed Fleece',
    sizes: ['M', 'L', 'XL'],
    description:
      'Jet-black heavyweight zip hoodie detailed with crisp chalk-white tribal flame linework wrapping the lower sleeves and hem.',
    baseColor: '#181a1e',
    accentColor: '#eceff2',
    roughness: 0.84,
  },
  {
    id: 'man-07',
    name: 'HALFTONE ACID TEE',
    category: 'man',
    silhouette: 'tee',
    pattern: 'halftone-acid',
    price: 220,
    era: '2002 Cyber Drop',
    condition: 'Rare · Grade A+',
    material: 'Enzyme-Washed Cotton Jersey',
    sizes: ['S', 'M', 'L'],
    description:
      'Sky-blue and acid-chartreuse cloud-dyed boxy tee finished with an embroidered yellow oval loops emblem at the left chest.',
    baseColor: '#5fa0d8',
    accentColor: '#d9ec3e',
    roughness: 0.82,
  },
  {
    id: 'man-08',
    name: 'STITCH OAT HOODIE',
    category: 'man',
    silhouette: 'zip-hoodie',
    pattern: 'oat-stitch',
    price: 275,
    era: '2003 Archive',
    condition: 'Re-worn · Grade A',
    material: 'Organic Loopback Terry',
    sizes: ['S', 'M', 'L'],
    description:
      'Warm stone-taupe zip hoodie outlined with vermilion contrast flatlock stitching along the princess seams and hood.',
    baseColor: '#9c9286',
    accentColor: '#c8342b',
    roughness: 0.86,
  },
  {
    id: 'man-09',
    name: 'ICE RAGLAN TEE',
    category: 'man',
    silhouette: 'tee',
    pattern: 'ice-raglan',
    price: 165,
    era: '2000 Archive',
    condition: 'Re-worn · Grade A',
    material: 'Soft Mercerized Cotton',
    sizes: ['S', 'M'],
    description:
      'Fitted Y2K raglan tee pairing glacier-blue cap sleeves against a slate-washed body with clean bound neckline.',
    baseColor: '#b7cde8',
    accentColor: '#3f4752',
    sleeveColor: '#b7cde8',
    roughness: 0.8,
  },
  {
    id: 'man-10',
    name: 'ASIYE ARCHIVE ZIP',
    category: 'man',
    silhouette: 'long-hoodie',
    pattern: 'sage-archive',
    price: 330,
    era: '2004 Berlin Drop',
    condition: 'Rare 1/1 · Grade A',
    material: 'Double-Faced Olive Jersey',
    sizes: ['M', 'L'],
    description:
      'Elongated sage-olive zip hoodie featuring crisp vertical white "asiye archive" sleeve typography and concealed zip pockets.',
    baseColor: '#6f796c',
    accentColor: '#eef0ec',
    roughness: 0.85,
  },
];

export const WOMAN_GARMENTS: GarmentItem[] = [
  {
    id: 'woman-01',
    name: 'MERCURY MESH TOP',
    category: 'woman',
    silhouette: 'cropped-top',
    pattern: 'silver-mesh',
    price: 215,
    era: '2001 Paris Archive',
    condition: 'Rare · Grade A+',
    material: 'Metallic Lurex Power Mesh',
    sizes: ['XS', 'S', 'M'],
    description:
      'Liquid-silver semi-sheer lurex long-sleeve with angled lettuce seams and elongated thumbhole cuffs.',
    baseColor: '#c9cfd8',
    accentColor: '#383f4a',
    metalness: 0.42,
    roughness: 0.35,
  },
  {
    id: 'woman-02',
    name: 'CHERRY VELOUR TRACK',
    category: 'woman',
    silhouette: 'zip-hoodie',
    pattern: 'cherry-velour',
    price: 295,
    era: '2003 LA Drop',
    condition: 'Re-worn · Grade A',
    material: 'Silk-Blend Plush Velour',
    sizes: ['XS', 'S', 'M'],
    description:
      'Deep cherry-crimson fitted velour zip hoodie with pearl piping and sculpted gothic zipper medallion.',
    baseColor: '#8d1931',
    accentColor: '#f7d8e0',
    roughness: 0.7,
  },
  {
    id: 'woman-03',
    name: 'CYBER FLUTTER TEE',
    category: 'woman',
    silhouette: 'tee',
    pattern: 'cyber-butterfly',
    price: 190,
    era: '2000 Tokyo Drop',
    condition: 'Rare 1/1 · Mint',
    material: 'Stretch Baby-Rib Cotton',
    sizes: ['XS', 'S', 'M'],
    description:
      'Optical white Y2K baby tee stamped with iridescent chrome-lime vector wing graphics across the chest.',
    baseColor: '#f2f3f4',
    accentColor: '#d9ec3e',
    roughness: 0.78,
  },
  {
    id: 'woman-04',
    name: 'PLUM RIB CARDIGAN',
    category: 'woman',
    silhouette: 'cardigan',
    pattern: 'plum-rib',
    price: 260,
    era: '2002 Antwerp',
    condition: 'Re-worn · Grade A',
    material: 'Fine Gauge Merino Rib',
    sizes: ['S', 'M'],
    description:
      'Asymmetric dark-plum ribbed zip cardigan with double-ended chrome hardware and articulated elbow darts.',
    baseColor: '#3c2539',
    accentColor: '#d9d3de',
    roughness: 0.85,
  },
  {
    id: 'woman-05',
    name: 'ACID HALO ZIP',
    category: 'woman',
    silhouette: 'cropped-top',
    pattern: 'acid-lime-crop',
    price: 240,
    era: '2k27 Curated Piece',
    condition: 'Rare · Deadstock',
    material: 'Technical Scuba Knit',
    sizes: ['XS', 'S', 'M'],
    description:
      'Volt-chartreuse cropped zip shell with black contoured raglan panels and high mock-neck collar.',
    baseColor: '#dfe838',
    accentColor: '#191c21',
    roughness: 0.56,
  },
  {
    id: 'woman-06',
    name: 'ONYX MOTO SHELL',
    category: 'woman',
    silhouette: 'track-jacket',
    pattern: 'onyx-moto',
    price: 390,
    era: '2001 Milano',
    condition: 'Rare 1/1 · Grade A+',
    material: 'Waxed Coated Twill',
    sizes: ['XS', 'S', 'M'],
    description:
      'Satin-waxed obsidian moto jacket with silver racing stripes, snap throat latch, and sculpted sleeve gussets.',
    baseColor: '#1d2026',
    accentColor: '#d6dce3',
    metalness: 0.25,
    roughness: 0.38,
  },
  {
    id: 'woman-07',
    name: 'PEARL ORGANZA SHELL',
    category: 'woman',
    silhouette: 'track-jacket',
    pattern: 'pearl-organza',
    price: 315,
    era: '2004 Seoul Drop',
    condition: 'Rare · Mint',
    material: 'Crinkled Silk-Nylon Organza',
    sizes: ['S', 'M'],
    description:
      'Luminous pearl-white translucent windbreaker with tonal matte drawcords and crisp architectural storm flap.',
    baseColor: '#e4e7eb',
    accentColor: '#8d96a1',
    roughness: 0.42,
  },
  {
    id: 'woman-08',
    name: 'COBALT RACER ZIP',
    category: 'woman',
    silhouette: 'zip-hoodie',
    pattern: 'cobalt-track',
    price: 270,
    era: '2002 Archive',
    condition: 'Re-worn · Grade A',
    material: 'Brushed Tricot Knit',
    sizes: ['XS', 'S', 'M'],
    description:
      'Electric cobalt racing zip with stark white shoulder stripes and twin vertical archive chest pockets.',
    baseColor: '#2552b0',
    accentColor: '#f5f6f8',
    roughness: 0.62,
  },
  {
    id: 'woman-09',
    name: 'ROSE CORSET TEE',
    category: 'woman',
    silhouette: 'harness-tee',
    pattern: 'rose-corset',
    price: 325,
    era: '2003 Paris Drop',
    condition: 'Rare 1/1 · Grade A',
    material: 'Cotton Jersey & Satin Strapping',
    sizes: ['XS', 'S', 'M'],
    description:
      'Blush-stone fitted jersey layered with sculpted charcoal corset boning seams and trailing satin waist ties.',
    baseColor: '#d8b4bc',
    accentColor: '#24272d',
    roughness: 0.75,
  },
  {
    id: 'woman-10',
    name: 'GRAPHITE MONO HOODIE',
    category: 'woman',
    silhouette: 'long-hoodie',
    pattern: 'graphite-mono',
    price: 285,
    era: '2004 Archive',
    condition: 'Re-worn · Grade A+',
    material: '460gsm Carbon-Washed Fleece',
    sizes: ['S', 'M', 'L'],
    description:
      'Elongated graphite fleece hoodie with crisp vertical "loops archive" tonal graphic along the left sleeve.',
    baseColor: '#525760',
    accentColor: '#f4ef28',
    roughness: 0.85,
  },
];

export const ALL_GARMENTS: GarmentItem[] = [...MAN_GARMENTS, ...WOMAN_GARMENTS];
