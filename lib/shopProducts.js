/**
 * Single source of truth for shop sticker products
 * Used by shop listing page and product detail pages
 */

const SHARED_FEATURES = ['Car-durable vinyl', 'UV-resistant', 'Weatherproof', '3-5 years outdoor use'];
const SHARED_SPECS = [
  { label: 'Material', value: 'Premium vinyl (matte finish)' },
  { label: 'Size', value: '2" × 3" die-cut' },
  { label: 'Durability', value: '3-5 years outdoor use' },
  { label: 'Application', value: 'Cars, laptops, water bottles, windows' },
];

/**
 * Resolve priceId from env at runtime (client or server)
 */
function getPriceId(envKey) {
  if (typeof process === 'undefined' || !process.env) return '';
  return process.env[envKey] || process.env[envKey.replace('NEXT_PUBLIC_', '')] || '';
}

/**
 * Build bundles with resolved priceIds
 */
function buildBundles(bundleConfig) {
  return bundleConfig.map((b) => ({
    ...b,
    priceId: getPriceId(b.priceIdKey),
    savings: b.freeShipping ? 'Free Shipping' : undefined,
  }));
}

export const SHOP_PRODUCTS = [
  {
    slug: 'sticker',
    name: 'I AM [RESIST] Vinyl Sticker',
    price: 6.0,
    tagline: 'Display resistance everywhere',
    description:
      "A premium die-cut vinyl sticker featuring the I AM [RESIST] flag. Designed as a quiet mark of refusal, not loud, not disposable, but meant to endure. Printed on weather-resistant, UV-protected vinyl and built to last through sun, rain, heat, and cold. Suitable for cars, laptops, water bottles, toolboxes, and anywhere resistance belongs. This isn't merch. It's a signal.",
    basePrice: 6.0,
    freeShippingThreshold: 20.0,
    image: '/resist_sticker.png',
    features: SHARED_FEATURES,
    specs: SHARED_SPECS,
    bundles: buildBundles([
      { quantity: 1, price: 6.0, label: '1 Sticker', productKey: 'individual', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_INDIVIDUAL', freeShipping: false },
      { quantity: 3, price: 14.0, label: '3 Stickers', productKey: 'threePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_3PACK', freeShipping: true },
      { quantity: 5, price: 20.0, label: '5 Stickers', productKey: 'fivePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_5PACK', freeShipping: true },
    ]),
  },
  {
    slug: 'gadsden',
    name: 'Gadsden Parody Vinyl Sticker',
    price: 6.0,
    tagline: "Don't tread on resistance",
    description:
      "Real patriots don't cosplay freedom. They defend it, consistently, for everyone. A premium die-cut vinyl sticker with a side of satire. Printed on weather-resistant, UV-protected vinyl and built to last through sun, rain, heat, and cold. Suitable for cars, laptops, water bottles, toolboxes, and anywhere resistance belongs.",
    basePrice: 6.0,
    freeShippingThreshold: 20.0,
    image: '/gadsen_sticker.png',
    features: SHARED_FEATURES,
    specs: SHARED_SPECS,
    bundles: buildBundles([
      { quantity: 1, price: 6.0, label: '1 Sticker', productKey: 'gadsdenIndividual', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_GADSDEN_INDIVIDUAL', freeShipping: false },
      { quantity: 3, price: 14.0, label: '3 Stickers', productKey: 'gadsdenThreePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_GADSDEN_3PACK', freeShipping: true },
      { quantity: 5, price: 20.0, label: '5 Stickers', productKey: 'gadsdenFivePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_GADSDEN_5PACK', freeShipping: true },
    ]),
  },
  {
    slug: 'taco',
    name: 'Trump TACO Vinyl Sticker',
    price: 6.0,
    tagline: 'Trump Always Chickens Out',
    description:
      "That's not the president! It's a chicken! Same quality as our other stickers: car-durable, weatherproof, UV-resistant, with a side of satire. Printed on weather-resistant, UV-protected vinyl and built to last through sun, rain, heat, and cold. Suitable for cars, laptops, water bottles, toolboxes, and anywhere a little humor belongs.",
    basePrice: 6.0,
    freeShippingThreshold: 20.0,
    image: '/trump_chicken.png',
    features: SHARED_FEATURES,
    specs: [
      ...SHARED_SPECS.filter((s) => s.label !== 'Size'),
      { label: 'Size', value: '3.5" × 3.5" square vinyl' },
    ],
    bundles: buildBundles([
      { quantity: 1, price: 6.0, label: '1 Sticker', productKey: 'tacoIndividual', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_TACO_INDIVIDUAL', freeShipping: false },
      { quantity: 3, price: 14.0, label: '3 Stickers', productKey: 'tacoThreePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_TACO_3PACK', freeShipping: true },
      { quantity: 5, price: 20.0, label: '5 Stickers', productKey: 'tacoFivePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_TACO_5PACK', freeShipping: true },
    ]),
  },
  {
    slug: 'all-mad-here',
    name: 'All Mad Here Vinyl Sticker',
    price: 6.0,
    tagline: "We're all mad here",
    description:
      "A premium die-cut vinyl sticker inspired by the Mad Hatter's tea party. Same quality as our other stickers: car-durable, weatherproof, UV-resistant, for cars, laptops, water bottles, and anywhere a little wonder belongs.",
    basePrice: 6.0,
    freeShippingThreshold: 20.0,
    image: '/all_mad_here.PNG',
    features: SHARED_FEATURES,
    specs: SHARED_SPECS,
    bundles: buildBundles([
      { quantity: 1, price: 6.0, label: '1 Sticker', productKey: 'allMadIndividual', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_ALL_MAD_INDIVIDUAL', freeShipping: false },
      { quantity: 3, price: 14.0, label: '3 Stickers', productKey: 'allMadThreePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_ALL_MAD_3PACK', freeShipping: true },
      { quantity: 5, price: 20.0, label: '5 Stickers', productKey: 'allMadFivePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_ALL_MAD_5PACK', freeShipping: true },
    ]),
  },
  {
    slug: 'antifa',
    name: '[ANTIFA] Bumper Sticker',
    price: 10.0,
    tagline: 'The organization is fake. The crackdown is real.',
    description:
      "They needed a monster. So they invented one.\n\nThere is no Antifa headquarters. No membership card. No uniform. No chain of command. Just people who refuse fascism, and a state desperate to turn dissent into a crime.\n\nAfter the first Texas rulings came down, the message was clear: make an example, build the myth, point to the punishment, and say, See? The enemy is real.\n\nThat is why this sticker exists.\n\nIt is bold because the lie is bold. It is absurd because the accusation is absurd. It is angry because some of us have served this country and know the difference between patriotism and obedience.\n\nSlap it somewhere visible. Let the cowards clutch pearls. Let the bootlickers explain the imaginary organization they're so afraid of.\n\nWeatherproof, UV-resistant, car-durable vinyl. Built for bumpers, toolboxes, laptops, water bottles, and anywhere else the myth needs mocking.",
    basePrice: 10.0,
    freeShippingThreshold: 24.0,
    image: '/antifa_sticker.png',
    features: SHARED_FEATURES,
    specs: [
      ...SHARED_SPECS.filter((s) => s.label !== 'Size'),
      { label: 'Size', value: '7.5" × 3.75" bumper sticker' },
    ],
    bundles: buildBundles([
      { quantity: 1, price: 10.0, label: '1 Sticker', productKey: 'antifaIndividual', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_ANTIFA_INDIVIDUAL', freeShipping: false },
      { quantity: 3, price: 24.0, label: '3 Stickers', productKey: 'antifaThreePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_ANTIFA_3PACK', freeShipping: true },
      { quantity: 5, price: 36.0, label: '5 Stickers', productKey: 'antifaFivePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_ANTIFA_5PACK', freeShipping: true },
    ]),
  },
  {
    slug: 'believe-nothing',
    name: 'BELIEVE NOTHING Bumper Sticker',
    price: 10.0,
    tagline: 'Believe nothing you hear, and only half what you see.',
    description:
      "Printed on weatherproof, UV-resistant, car-durable vinyl. Built for bumpers, toolboxes, laptops, and anywhere a claim needs a second look.",
    basePrice: 10.0,
    freeShippingThreshold: 24.0,
    image: '/believe-nothing-bumper-sticker.png',
    features: SHARED_FEATURES,
    specs: [
      ...SHARED_SPECS.filter((s) => s.label !== 'Size'),
      { label: 'Size', value: '11" × 3" bumper sticker' },
    ],
    bundles: buildBundles([
      { quantity: 1, price: 10.0, label: '1 Sticker', productKey: 'believeNothingIndividual', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_BELIEVE_NOTHING_INDIVIDUAL', freeShipping: false },
      { quantity: 3, price: 24.0, label: '3 Stickers', productKey: 'believeNothingThreePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_BELIEVE_NOTHING_3PACK', freeShipping: true },
      { quantity: 5, price: 36.0, label: '5 Stickers', productKey: 'believeNothingFivePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_BELIEVE_NOTHING_5PACK', freeShipping: true },
    ]),
  },
  {
    slug: 'inverted-flag',
    name: 'RESIST — A Nation in Distress',
    price: 10.0,
    tagline: 'American sovereignty. Foreign allegiance.',
    description:
      "The inverted American flag represents a nation in distress. The replacement of the fifty stars with the Star of David represents my opposition to the American–Israeli alliance and what I perceive to be the prioritization of Israeli interests by American political leadership.\n\nI question why our elected officials are so committed to defending the interests of another nation, often at the expense of their own constituents.\n\nMy opposition is to the State of Israel, its government, and its relationship with our government — not to Judaism or the Jewish people.\n\nNo foreign government is entitled to our allegiance. No political alliance should be beyond scrutiny.\n\nThis is my expression of dissent.",
    basePrice: 10.0,
    freeShippingThreshold: 24.0,
    image: '/inverted-flag-resistance-sticker.png',
    imageAspect: '2 / 1',
    imageNote: '7.5" × 3.75" bumper sticker',
    requiresCompleteConfiguration: true,
    features: SHARED_FEATURES,
    specs: [
      ...SHARED_SPECS.filter((s) => s.label !== 'Size'),
      { label: 'Size', value: '7.5" × 3.75" bumper sticker' },
    ],
    bundles: buildBundles([
      { quantity: 1, price: 10.0, label: '1 Sticker', productKey: 'invertedFlagIndividual', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_INDIVIDUAL', freeShipping: false },
      { quantity: 3, price: 24.0, label: '3 Stickers', productKey: 'invertedFlagThreePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_3PACK', freeShipping: true },
      { quantity: 5, price: 36.0, label: '5 Stickers', productKey: 'invertedFlagFivePack', priceIdKey: 'NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_5PACK', freeShipping: true },
    ]),
  },
];

export const PRODUCT_SLUGS = SHOP_PRODUCTS.map((p) => p.slug);

function readEnv(name) {
  if (typeof process === 'undefined' || !process.env || !name) return '';
  const value = process.env[name];
  return value == null ? '' : String(value).trim();
}

/**
 * Products that require their own Printify product and Stripe prices stay
 * out of the public catalog until every enabled purchase option is configured.
 * Price IDs resolve the same way as bundle checkout: NEXT_PUBLIC_ first, then
 * the unprefixed STRIPE_PRICE_ID_* server fallback.
 * @param {Object|null|undefined} product
 */
export function isPublicCatalogProduct(product) {
  if (!product?.requiresCompleteConfiguration) return true;
  if (!readEnv('PRINTIFY_PRODUCT_ID_INVERTED_FLAG')) return false;
  return (product.bundles || []).every((bundle) => String(getPriceId(bundle.priceIdKey) || '').trim());
}

export function getPublicShopProducts() {
  return SHOP_PRODUCTS.filter(isPublicCatalogProduct);
}

export function getPublicProductSlugs() {
  return getPublicShopProducts().map((product) => product.slug);
}

/**
 * Get product by slug
 * @param {string} slug - Product slug (sticker, gadsden, taco, all-mad-here, antifa, believe-nothing, inverted-flag)
 * @returns {Object|null} Product config or null
 */
export function getProductBySlug(slug) {
  return SHOP_PRODUCTS.find((p) => p.slug === slug) || null;
}
