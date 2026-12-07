import { describe, expect, it } from 'vitest';
import {
  resolveCartLinePrintifyProductId,
  resolveCartLinePrintifyVariantId,
  resolveSingleItemPrintifyProductId,
  selectEnabledVariant,
} from '@/lib/fulfillment/printify';

const variants = [
  { id: 111, is_enabled: true },
  { id: 222, is_enabled: true },
  { id: 333, is_enabled: false },
];

describe('selectEnabledVariant', () => {
  it('keeps the first enabled variant when no variant id is configured', () => {
    expect(selectEnabledVariant(variants, '')?.id).toBe(111);
    expect(selectEnabledVariant(variants)?.id).toBe(111);
  });

  it('uses the configured variant when it is enabled', () => {
    expect(selectEnabledVariant(variants, '222')?.id).toBe(222);
    expect(selectEnabledVariant(variants, 222)?.id).toBe(222);
  });

  it('does not select a configured variant that is disabled', () => {
    expect(selectEnabledVariant(variants, '333')).toBeNull();
  });

  it('does not fall back to another variant when the configured id is missing', () => {
    expect(selectEnabledVariant(variants, '999')).toBeNull();
  });
});

describe('dedicated Printify product ids', () => {
  const dedicated = {
    requireDedicatedPrintifyProduct: true,
    printifyProductId: '6b15f79bd3cf4df8eb0ed5af',
    productSlug: 'inverted-flag',
  };

  it('uses the sole enabled variant when no variant id is configured', () => {
    expect(selectEnabledVariant(variants, '')?.id).toBe(111);
    expect(resolveCartLinePrintifyVariantId(
      { slug: 'inverted-flag', printifyVariantId: '222' },
      dedicated,
    )).toBe('');
  });

  it('keeps a dedicated cart line on its own Printify product', () => {
    expect(resolveCartLinePrintifyProductId(
      { slug: 'inverted-flag', sku: 'INVERTED-FLAG-STICKER-001', printifyProductId: 'shared-sticker' },
      dedicated,
    )).toBe('6b15f79bd3cf4df8eb0ed5af');
  });

  it('does not substitute another sticker when the dedicated id is missing', () => {
    expect(resolveCartLinePrintifyProductId(
      { slug: 'inverted-flag', sku: 'INVERTED-FLAG-STICKER-001', printifyProductId: 'shared-sticker' },
      { requireDedicatedPrintifyProduct: true, printifyProductId: '', productSlug: 'inverted-flag' },
    )).toBe('');
    expect(resolveSingleItemPrintifyProductId({
      productConfig: { requireDedicatedPrintifyProduct: true, printifyProductId: '', productSlug: 'inverted-flag' },
      metadataProductId: 'shared-sticker',
      sku: 'INVERTED-FLAG-STICKER-001',
      fallbackProductId: 'shared-sticker',
    })).toBe('');
  });

  it('still allows other stickers to use their configured or fallback product id', () => {
    expect(resolveSingleItemPrintifyProductId({
      productConfig: { printifyProductId: 'antifa-id', productSlug: 'antifa' },
      metadataProductId: '',
      sku: 'ANTIFA-STICKER-001',
      fallbackProductId: 'shared-sticker',
    })).toBe('antifa-id');
    expect(resolveCartLinePrintifyProductId(
      { slug: 'antifa', printifyProductId: 'antifa-id', printifyVariantId: '222' },
      null,
    )).toBe('antifa-id');
    expect(resolveCartLinePrintifyVariantId(
      { slug: 'antifa', printifyVariantId: '222' },
      null,
    )).toBe('222');
  });
});
