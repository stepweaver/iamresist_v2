import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const DEDICATED_PRINTIFY_ID = '6b15f79bd3cf4df8eb0ed5af';
const SHARED_PRINTIFY_ID = 'shared-resist-sticker';

const ENV_KEYS = [
  'PRINTIFY_PRODUCT_ID',
  'PRINTIFY_PRODUCT_ID_ANTIFA',
  'PRINTIFY_PRODUCT_ID_INVERTED_FLAG',
  'NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_INDIVIDUAL',
  'NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_3PACK',
  'NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_5PACK',
  'STRIPE_PRICE_ID_INVERTED_FLAG_INDIVIDUAL',
  'STRIPE_PRICE_ID_INVERTED_FLAG_3PACK',
  'STRIPE_PRICE_ID_INVERTED_FLAG_5PACK',
];

const PUBLIC_PRICE_ENV = {
  NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_INDIVIDUAL: 'price_inverted_flag_individual',
  NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_3PACK: 'price_inverted_flag_3pack',
  NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_5PACK: 'price_inverted_flag_5pack',
};

const SERVER_PRICE_ENV = {
  STRIPE_PRICE_ID_INVERTED_FLAG_INDIVIDUAL: 'price_inverted_flag_individual_server',
  STRIPE_PRICE_ID_INVERTED_FLAG_3PACK: 'price_inverted_flag_3pack_server',
  STRIPE_PRICE_ID_INVERTED_FLAG_5PACK: 'price_inverted_flag_5pack_server',
};

const previousEnv = new Map();

function setEnv(values) {
  for (const key of ENV_KEYS) {
    if (!previousEnv.has(key)) previousEnv.set(key, process.env[key]);
    delete process.env[key];
  }
  for (const [key, value] of Object.entries(values)) {
    process.env[key] = value;
  }
}

afterEach(() => {
  for (const [key, value] of previousEnv) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  previousEnv.clear();
  vi.resetModules();
});

async function loadModules() {
  vi.resetModules();
  const shop = await import('@/lib/shopProducts');
  const products = await import('@/lib/config/products');
  const checkout = await import('@/lib/server/validators/checkout');
  const stripe = await import('@/lib/stripe');
  return { shop, products, checkout, stripe };
}

function pngSize(filePath) {
  const bytes = fs.readFileSync(filePath);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe('RESIST — Inverted Flag catalog', () => {
  it('keeps the bumper sticker out of the public catalog while configuration is incomplete', async () => {
    setEnv({ PRINTIFY_PRODUCT_ID: SHARED_PRINTIFY_ID });
    const { shop } = await loadModules();
    const product = shop.getProductBySlug('inverted-flag');

    expect(product?.name).toBe('RESIST — A Nation in Distress');
    expect(product?.tagline).toBe('American sovereignty. Foreign allegiance.');
    expect(product?.description.startsWith('The inverted American flag represents a nation in distress.')).toBe(true);
    expect(product?.description).not.toMatch(/vinyl|weatherproof|UV-resistant|bumper/i);
    expect(product?.slug).toBe('inverted-flag');
    expect(shop.getPublicProductSlugs()).not.toContain('inverted-flag');
    expect(shop.getPublicShopProducts().map((entry) => entry.slug)).not.toContain('inverted-flag');
    expect(shop.getPublicProductSlugs()).toEqual(expect.arrayContaining(['sticker', 'antifa', 'believe-nothing']));
  });

  it('uses the supplied 2:1 artwork and does not point at the missing webp', async () => {
    const { shop } = await loadModules();
    const product = shop.getProductBySlug('inverted-flag');
    const filePath = path.join(process.cwd(), 'public', product.image.slice(1));
    const webpPath = path.join(process.cwd(), 'public', 'Inverted Flag Resistance Sticker.webp');

    expect(product.image).toBe('/inverted-flag-resistance-sticker.png');
    expect(product.imageAspect).toBe('2 / 1');
    expect(fs.existsSync(webpPath)).toBe(false);
    expect(fs.existsSync(filePath)).toBe(true);
    expect(pngSize(filePath)).toEqual({ width: 1774, height: 887 });
  });

  it('publishes only after the dedicated Printify id and every Stripe price are set', async () => {
    setEnv({
      PRINTIFY_PRODUCT_ID: SHARED_PRINTIFY_ID,
      PRINTIFY_PRODUCT_ID_INVERTED_FLAG: DEDICATED_PRINTIFY_ID,
      ...PUBLIC_PRICE_ENV,
    });
    const { shop } = await loadModules();
    const product = shop.getProductBySlug('inverted-flag');

    expect(shop.isPublicCatalogProduct(product)).toBe(true);
    expect(shop.getPublicProductSlugs()).toContain('inverted-flag');
    expect(product.image).toBe('/inverted-flag-resistance-sticker.png');
    expect(product.imageAspect).toBe('2 / 1');
    expect(product.specs.find((spec) => spec.label === 'Size')?.value).toBe('7.5" × 3.75" bumper sticker');
    expect(product.bundles.map((bundle) => [bundle.quantity, bundle.price, bundle.freeShipping])).toEqual([
      [1, 10, false],
      [3, 24, true],
      [5, 36, true],
    ]);
  });
});

describe('RESIST — Inverted Flag price resolution', () => {
  it('uses the same NEXT_PUBLIC price on the catalog and the server, and ignores another sticker id', async () => {
    setEnv({
      PRINTIFY_PRODUCT_ID: SHARED_PRINTIFY_ID,
      PRINTIFY_PRODUCT_ID_ANTIFA: 'antifa-product',
      PRINTIFY_PRODUCT_ID_INVERTED_FLAG: DEDICATED_PRINTIFY_ID,
      ...SERVER_PRICE_ENV,
      ...PUBLIC_PRICE_ENV,
    });
    const { shop, products } = await loadModules();
    const product = shop.getProductBySlug('inverted-flag');

    for (const bundle of product.bundles) {
      const config = products.PRODUCT_CONFIG[bundle.productKey];
      expect(bundle.priceId).toBe(PUBLIC_PRICE_ENV[bundle.priceIdKey]);
      expect(config.priceId).toBe(bundle.priceId);
      expect(config.printifyProductId).toBe(DEDICATED_PRINTIFY_ID);
      expect(config.printifyProductId).not.toBe(SHARED_PRINTIFY_ID);
      expect(config.printifyVariantId).toBeUndefined();
      expect(config.productName).toBe('RESIST — A Nation in Distress');
    }
  });

  it('falls back to the unprefixed server price keys when the public keys are unset', async () => {
    setEnv({
      PRINTIFY_PRODUCT_ID_INVERTED_FLAG: DEDICATED_PRINTIFY_ID,
      ...SERVER_PRICE_ENV,
    });
    const { shop, products } = await loadModules();
    const product = shop.getProductBySlug('inverted-flag');
    const expected = {
      invertedFlagIndividual: SERVER_PRICE_ENV.STRIPE_PRICE_ID_INVERTED_FLAG_INDIVIDUAL,
      invertedFlagThreePack: SERVER_PRICE_ENV.STRIPE_PRICE_ID_INVERTED_FLAG_3PACK,
      invertedFlagFivePack: SERVER_PRICE_ENV.STRIPE_PRICE_ID_INVERTED_FLAG_5PACK,
    };

    for (const bundle of product.bundles) {
      expect(bundle.priceId).toBe(expected[bundle.productKey]);
      expect(products.PRODUCT_CONFIG[bundle.productKey].priceId).toBe(expected[bundle.productKey]);
    }
  });
});

describe('RESIST — Inverted Flag checkout', () => {
  it('rejects checkout while the dedicated configuration is incomplete', async () => {
    setEnv({
      PRINTIFY_PRODUCT_ID: SHARED_PRINTIFY_ID,
      PRINTIFY_PRODUCT_ID_ANTIFA: 'antifa-product',
      ...PUBLIC_PRICE_ENV,
    });
    const { checkout } = await loadModules();
    const missingPrintify = checkout.validateAndNormalizeCart({
      cart: [{ slug: 'inverted-flag', productKey: 'invertedFlagIndividual', quantity: 1 }],
    });
    expect(missingPrintify.ok).toBe(false);
    expect(missingPrintify.error).toBe('This item is not available for checkout');

    setEnv({
      PRINTIFY_PRODUCT_ID_INVERTED_FLAG: DEDICATED_PRINTIFY_ID,
      NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_INDIVIDUAL: PUBLIC_PRICE_ENV.NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_INDIVIDUAL,
      NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_3PACK: PUBLIC_PRICE_ENV.NEXT_PUBLIC_STRIPE_PRICE_ID_INVERTED_FLAG_3PACK,
    });
    const { checkout: partial } = await loadModules();
    const missingFivePack = partial.validateAndNormalizeCart({
      cart: [{ slug: 'inverted-flag', productKey: 'invertedFlagFivePack', quantity: 1 }],
    });
    expect(missingFivePack.ok).toBe(false);
  });

  it('accepts a configured purchase and keeps the dedicated Printify product with no variant id', async () => {
    setEnv({
      PRINTIFY_PRODUCT_ID: SHARED_PRINTIFY_ID,
      PRINTIFY_PRODUCT_ID_INVERTED_FLAG: DEDICATED_PRINTIFY_ID,
      ...PUBLIC_PRICE_ENV,
    });
    const { checkout, stripe } = await loadModules();
    const result = checkout.validateAndNormalizeCart({
      cart: [
        { slug: 'inverted-flag', productKey: 'invertedFlagIndividual', quantity: 1 },
        { slug: 'inverted-flag', productKey: 'invertedFlagThreePack', quantity: 1 },
        { slug: 'inverted-flag', productKey: 'invertedFlagFivePack', quantity: 1 },
      ],
    });

    expect(result.ok).toBe(true);
    expect(result.items.map((item) => item.productKey)).toEqual([
      'invertedFlagFivePack',
      'invertedFlagIndividual',
      'invertedFlagThreePack',
    ]);
    for (const item of result.items) {
      expect(item.printifyProductId).toBe(DEDICATED_PRINTIFY_ID);
      expect(item.printifyVariantId).toBe('');
      expect(item.productName).toBe('RESIST — A Nation in Distress');
      expect(item.sku).toMatch(/^INVERTED-FLAG-STICKER-00[135]$/);
    }
    expect(stripe.getProductDisplayName('INVERTED-FLAG-STICKER-001')).toBe('RESIST — A Nation in Distress');

    const skus = Object.values(stripe.PRODUCT_CONFIG).map((config) => config.sku);
    expect(new Set(skus).size).toBe(skus.length);
  });
});
