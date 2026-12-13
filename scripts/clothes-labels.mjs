// תיאורים באנגלית לכל תת-קטגוריה ודוגמה - ליצירת ההטבעות (embeddings) של MobileCLIP לזיהוי בגדים מתמונה.
// מריצים: node scripts/build-clothes-embeddings.mjs  (יוצר src/lib/clothesEmbeddings.json)
export const SUB_LABELS = {
  tshirt: "a t-shirt", tank: "a tank top", polo: "a polo shirt", shirt: "a dress shirt with buttons", casual_shirt: "a casual button-up shirt",
  blouse: "a women's blouse", longsleeve: "a thin long sleeve t-shirt", warm_top: "a thick warm long sleeve top", knit_top: "a thin knit top", crop_top: "a crop top", sport_top: "a sports athletic top",
  sweater: "a knitted sweater", cardigan: "a cardigan", sweatshirt: "a crewneck sweatshirt", hoodie: "a hoodie", blazer: "a blazer jacket",
  vest: "a sweater vest", overshirt: "an overshirt shacket", sport_layer: "a zip-up sports jacket",
  light_jacket: "a light jacket", denim_jacket: "a denim jacket", leather_jacket: "a leather jacket", bomber: "a bomber jacket", trench: "a trench coat",
  coat: "a long wool coat", puffer: "a puffer down jacket", windbreaker: "a windbreaker",
  jeans: "a pair of jeans", chinos: "chino pants", trousers: "tailored dress trousers", cargo: "cargo pants", linen_pants: "linen pants",
  shorts: "shorts", tailored_shorts: "tailored shorts", sweatpants: "sweatpants joggers", skirt: "a short skirt", midi_skirt: "a long midi skirt",
  sport_shorts: "athletic running shorts", leggings: "leggings",
  dress_casual: "a casual summer dress", dress_elegant: "an elegant evening dress", knit_dress: "a knitted sweater dress", jumpsuit: "a jumpsuit",
  sneakers: "sneakers", sport_shoes: "running shoes", loafers: "loafers", dress_shoes: "leather dress shoes", boots: "boots", chelsea: "chelsea boots",
  sandals: "sandals", flip_flops: "flip flops", heels: "high heels", flats: "ballet flats",
  bag: "a handbag", belt: "a leather belt", hat: "a hat", scarf: "a scarf", jewelry: "a watch or jewelry",
};

export const PATTERN_LABELS = {
  solid: "a plain solid color garment", texture: "a textured knit or corduroy garment", pinstripe: "a garment with thin pinstripes",
  stripes: "a striped garment", checks: "a plaid checkered garment", houndstooth: "a houndstooth herringbone garment",
  floral: "a floral print garment", dots: "a polka dot garment", animal: "a leopard animal print garment", print: "a garment with an abstract print",
  graphic: "a t-shirt with a graphic logo print", camo: "a camouflage print garment",
};
