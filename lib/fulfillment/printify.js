/**
 * PrintifyProvider - Printify print-on-demand fulfillment
 * API: https://developers.printify.com/
 */

import "server-only";
import { FulfillmentProvider, normalizeStatus } from './provider.js';
import { env } from '@/lib/env';
import { MAX_LINE_ITEM_QUANTITY } from '@/lib/constants/shopLimits';

const PRINTIFY_API_BASE = 'https://api.printify.com/v1';

function extractShopId(shopIdOrUrl) {
  if (!shopIdOrUrl) return null;
  if (/^\d+$/.test(shopIdOrUrl.trim())) return shopIdOrUrl.trim();
  const match = shopIdOrUrl.match(/\/store\/(\d+)/);
  return match ? match[1] : shopIdOrUrl.trim();
}

function assertLineQuantity(q, label) {
  if (!Number.isInteger(q) || q < 1 || q > MAX_LINE_ITEM_QUANTITY) {
    throw new Error(`${label}: quantity must be an integer from 1 to ${MAX_LINE_ITEM_QUANTITY}`);
  }
}

/**
 * Prefer a configured variant when the catalog names one.
 * Products without a variant id keep the first enabled variant.
 * @param {Array<{id: string|number, is_enabled?: boolean}>|undefined} variants
 * @param {string|number} [preferredVariantId]
 */
export function selectEnabledVariant(variants, preferredVariantId) {
  const list = Array.isArray(variants) ? variants : [];
  const preferred = preferredVariantId == null ? '' : String(preferredVariantId).trim();
  if (preferred) {
    return list.find((v) => String(v.id) === preferred && v.is_enabled) || null;
  }
  return list.find((v) => v.is_enabled) || null;
}

const DEDICATED_PRINTIFY_SLUGS = new Set(['inverted-flag']);
const DEDICATED_PRINTIFY_SKU_PREFIXES = ['INVERTED-FLAG-STICKER'];

function cleanId(value) {
  return value == null ? '' : String(value).trim();
}

/**
 * A line that must use its own Printify product cannot inherit another sticker's id.
 * @param {{ slug?: string, sku?: string }|null|undefined} line
 * @param {{ requireDedicatedPrintifyProduct?: boolean, productSlug?: string }|null|undefined} productConfig
 */
export function lineRequiresDedicatedPrintifyProduct(line, productConfig) {
  if (productConfig?.requireDedicatedPrintifyProduct === true) return true;
  const slug = line?.slug || productConfig?.productSlug || '';
  if (DEDICATED_PRINTIFY_SLUGS.has(slug)) return true;
  const sku = String(line?.sku || '');
  return DEDICATED_PRINTIFY_SKU_PREFIXES.some((prefix) => sku.startsWith(prefix));
}

/**
 * Single-item fulfillment. Dedicated products ignore metadata and the shared sticker fallback.
 * @param {{ productConfig?: { requireDedicatedPrintifyProduct?: boolean, printifyProductId?: string, productSlug?: string }|null, metadataProductId?: string, sku?: string, fallbackProductId?: string }} options
 */
export function resolveSingleItemPrintifyProductId({
  productConfig,
  metadataProductId,
  sku,
  fallbackProductId,
} = {}) {
  if (lineRequiresDedicatedPrintifyProduct({ sku, slug: productConfig?.productSlug }, productConfig)) {
    return cleanId(productConfig?.printifyProductId);
  }
  return cleanId(metadataProductId) || cleanId(productConfig?.printifyProductId) || cleanId(fallbackProductId);
}

/**
 * Cart fulfillment. Dedicated lines use only the configured product id.
 * An empty result means the order must not be sent to another sticker.
 */
export function resolveCartLinePrintifyProductId(line, productConfig) {
  if (lineRequiresDedicatedPrintifyProduct(line, productConfig)) {
    return cleanId(productConfig?.printifyProductId);
  }
  return cleanId(line?.printifyProductId);
}

/**
 * Dedicated products leave the variant unset so Printify uses its sole enabled variant.
 */
export function resolveCartLinePrintifyVariantId(line, productConfig) {
  if (lineRequiresDedicatedPrintifyProduct(line, productConfig)) return '';
  return cleanId(line?.printifyVariantId || productConfig?.printifyVariantId);
}

function missingVariantMessage(productId, preferredVariantId) {
  const preferred = preferredVariantId == null ? '' : String(preferredVariantId).trim();
  if (preferred) {
    return productId
      ? `Configured variant ${preferred} is not enabled for product ${productId}`
      : `Configured variant ${preferred} is not enabled for product`;
  }
  return productId
    ? `No enabled variants for product ${productId}`
    : 'No enabled variants found for product';
}

function toProviderError(error) {
  return {
    message: error?.message || 'Printify request failed',
    status: error?.status ?? null,
    responseBody: error?.responseBody ?? null,
    retryable: error?.retryable === true,
  };
}

export class PrintifyProvider extends FulfillmentProvider {
  constructor(config = {}) {
    super(config);
    this.name = 'printify';
    this.apiToken = (config.apiToken || env.PRINTIFY_API_TOKEN || '').trim();
    const rawShopId = config.shopId || env.PRINTIFY_SHOP_ID;
    this.shopId = extractShopId(rawShopId);
    if (!this.apiToken) console.warn('PrintifyProvider: PRINTIFY_API_TOKEN not configured');
    if (!this.shopId) console.warn('PrintifyProvider: PRINTIFY_SHOP_ID not configured');
  }

  async request(endpoint, options = {}) {
    const url = `${PRINTIFY_API_BASE}${endpoint}`;
    let response;
    try {
      response = await fetch(url, {
        ...options,
        headers: {
          Authorization: `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
          'User-Agent': 'I-AM-RESIST-Shop/1.0',
          ...options.headers,
        },
      });
    } catch (e) {
      const err = new Error(e?.message || 'Printify network error');
      err.retryable = true;
      err.cause = e;
      throw err;
    }
    const errorText = await response.text();
    if (!response.ok) {
      const err = new Error(`Printify API error (${response.status}): ${errorText}`);
      err.status = response.status;
      err.responseBody = errorText;
      err.retryable = response.status === 429 || response.status >= 500;
      throw err;
    }
    return errorText ? JSON.parse(errorText) : null;
  }

  async retryOperation(operation, maxRetries = 3, initialDelay = 1000) {
    let lastError;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        const retry = error.retryable === true;
        if (!retry) throw error;
        if (attempt < maxRetries) {
          const delay = initialDelay * Math.pow(2, attempt);
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }
    throw lastError;
  }

  /**
   * Create a Printify order (single-item XOR cart mode).
   * @param {Object} options
   * @param {string} options.orderId
   * @param {Object} options.shippingAddress
   * @param {string} options.customerEmail
   * @param {string} [options.productSku] - Single mode: Printify blueprint product id
   * @param {number} [options.quantity] - Single mode
   * @param {Array<{printifyProductId: string, printifyVariantId?: string, quantity: number}>} [options.lineItems] - Cart mode
   * @param {string} [options.printifyVariantId] - Single mode: configured Printify variant id
   */
  async createOrder({ orderId, shippingAddress, productSku, quantity, customerEmail, lineItems, printifyVariantId }) {
    const hasLineItems = Array.isArray(lineItems) && lineItems.length > 0;
    const hasSingle = productSku != null && String(productSku).length > 0;

    if (hasLineItems && hasSingle) {
      throw new Error('createOrder: pass either lineItems or productSku, not both');
    }
    if (!hasLineItems && !hasSingle) {
      throw new Error('createOrder: lineItems or productSku is required');
    }

    try {
      let printifyLineItems = [];

      if (hasLineItems) {
        for (const item of lineItems) {
          assertLineQuantity(item.quantity, `lineItems[${item.printifyProductId}]`);
          const product = await this.getProduct(item.printifyProductId);
          if (!product) {
            return { success: false, error: `Product not found: ${item.printifyProductId}`, externalOrderId: null, status: 'error' };
          }
          const variant = selectEnabledVariant(product.variants, item.printifyVariantId);
          if (!variant) {
            return {
              success: false,
              error: missingVariantMessage(item.printifyProductId, item.printifyVariantId),
              externalOrderId: null,
              status: 'error',
            };
          }
          printifyLineItems.push({
            product_id: item.printifyProductId,
            variant_id: variant.id,
            quantity: item.quantity,
          });
        }
      } else {
        const q = quantity ?? 1;
        assertLineQuantity(q, 'quantity');
        const product = await this.getProduct(productSku);
        if (!product) {
          return { success: false, error: `Product not found: ${productSku}`, externalOrderId: null, status: 'error' };
        }
        const variant = selectEnabledVariant(product.variants, printifyVariantId);
        if (!variant) {
          return { success: false, error: missingVariantMessage('', printifyVariantId), externalOrderId: null, status: 'error' };
        }
        printifyLineItems = [{ product_id: productSku, variant_id: variant.id, quantity: q }];
      }

      const orderPayload = {
        external_id: orderId,
        label: `Order ${orderId}`,
        line_items: printifyLineItems,
        shipping_method: 1,
        send_shipping_notification: true,
        address_to: {
          first_name: this.extractFirstName(shippingAddress?.name),
          last_name: this.extractLastName(shippingAddress?.name),
          email: customerEmail || '',
          phone: '',
          country: shippingAddress?.country || 'US',
          region: shippingAddress?.state || '',
          address1: shippingAddress?.line1 || '',
          address2: shippingAddress?.line2 || '',
          city: shippingAddress?.city || '',
          zip: shippingAddress?.postal_code || '',
        },
      };
      const result = await this.retryOperation(() =>
        this.request(`/shops/${this.shopId}/orders.json`, { method: 'POST', body: JSON.stringify(orderPayload) })
      );
      const printifyOrderId = String(result.id);
      try {
        await this.retryOperation(() => this.sendToProduction(printifyOrderId));
      } catch (prodErr) {
        console.error('Printify sendToProduction failed after order create:', prodErr);
        return {
          success: false,
          partial: true,
          externalOrderId: printifyOrderId,
          error: prodErr.message,
          providerError: toProviderError(prodErr),
          status: 'error',
          productionFailed: true,
        };
      }
      return { success: true, externalOrderId: printifyOrderId, status: normalizeStatus(result.status) };
    } catch (error) {
      console.error('Printify createOrder error:', error);
      return {
        success: false,
        error: error.message,
        providerError: toProviderError(error),
        externalOrderId: null,
        status: 'error',
      };
    }
  }

  async sendToProduction(printifyOrderId) {
    return this.request(`/shops/${this.shopId}/orders/${printifyOrderId}/send_to_production.json`, { method: 'POST' });
  }

  /**
   * Retry production submit when order already exists at Printify (partial success recovery).
   */
  async retrySendToProduction(printifyOrderId) {
    try {
      await this.retryOperation(() => this.sendToProduction(printifyOrderId));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message, providerError: toProviderError(error) };
    }
  }

  async findOrderByExternalId(externalId, limit = 50) {
    if (!externalId) return null;
    const orders = await this.request(`/shops/${this.shopId}/orders.json?page=1&limit=${limit}`);
    if (!Array.isArray(orders)) return null;
    const match = orders.find((o) => String(o.external_id || '') === String(externalId));
    return match ? String(match.id) : null;
  }

  async getProduct(productId) {
    try {
      return await this.request(`/shops/${this.shopId}/products/${productId}.json`);
    } catch (error) {
      console.error('Error fetching product:', error);
      return null;
    }
  }

  async getOrderStatus(externalOrderId) {
    try {
      const order = await this.request(`/shops/${this.shopId}/orders/${externalOrderId}.json`);
      return {
        status: normalizeStatus(order.status),
        trackingNumber: order.shipments?.[0]?.tracking_number || null,
        trackingUrl: order.shipments?.[0]?.url || null,
        carrier: order.shipments?.[0]?.carrier || null,
      };
    } catch (error) {
      console.error('Printify getOrderStatus error:', error);
      return { status: 'error', trackingNumber: null, trackingUrl: null };
    }
  }

  async cancelOrder(externalOrderId) {
    try {
      await this.request(`/shops/${this.shopId}/orders/${externalOrderId}/cancel.json`, { method: 'POST' });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async parseWebhookPayload(payload) {
    const { resource } = payload;
    return {
      orderId: resource?.id,
      externalId: resource?.external_id,
      status: normalizeStatus(resource?.status),
      tracking: resource?.shipments?.[0]
        ? {
            trackingNumber: resource.shipments[0].tracking_number,
            trackingUrl: resource.shipments[0].url,
            carrier: resource.shipments[0].carrier,
          }
        : null,
    };
  }

  extractFirstName(fullName) {
    if (!fullName) return '';
    const parts = fullName.trim().split(' ');
    return parts[0] || '';
  }

  extractLastName(fullName) {
    if (!fullName) return '';
    const parts = fullName.trim().split(' ');
    return parts.slice(1).join(' ') || parts[0] || '';
  }
}
