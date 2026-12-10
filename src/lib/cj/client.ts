import "server-only";
import { getEnv } from "@/lib/env";

/**
 * CJ Dropshipping API v2 client.
 * Auth: API key -> short-lived access token (cached in-process).
 * Docs: https://developers.cjdropshipping.com/en/api/api2/
 */

const DEFAULT_BASE = "https://developers.cjdropshipping.com/api2.0/v1";
const TOKEN_TTL_MS = 90 * 60 * 1000; // refresh well before expiry

export function isCjConfigured(): boolean {
  return Boolean(getEnv().CJ_API_KEY);
}

function base(): string {
  return getEnv().CJ_API_BASE ?? DEFAULT_BASE;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.token;
  const apiKey = getEnv().CJ_API_KEY;
  if (!apiKey) throw new Error("CJ_API_KEY is not configured.");
  const res = await fetch(`${base()}/authentication/getAccessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey }),
    cache: "no-store",
  });
  const json = await res.json();
  if (!json?.result || !json?.data?.accessToken) {
    throw new Error(`CJ auth failed: ${json?.message ?? res.status}`);
  }
  cachedToken = {
    token: json.data.accessToken,
    expiresAt: Date.now() + TOKEN_TTL_MS,
  };
  return cachedToken.token;
}

async function cjFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  const res = await fetch(`${base()}${path}`, {
    ...init,
    headers: {
      "CJ-Access-Token": token,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const json = await res.json();
  if (json?.code !== 200 || json?.result === false) {
    // Token may have expired mid-flight — retry once with a fresh token.
    if (json?.code === 1600001) {
      cachedToken = null;
      return cjFetch<T>(path, init);
    }
    throw new Error(`CJ API error ${json?.code}: ${json?.message ?? res.status}`);
  }
  return json.data as T;
}

// ---------- Types (subset of CJ API v2 responses) ----------

export interface CjProductListItem {
  id?: string;
  pid?: string;
  nameEn?: string;
  productNameEn?: string;
  sku?: string;
  productSku?: string;
  bigImage?: string;
  productImage?: string;
  sellPrice?: string; // USD cost
  nowPrice?: string;
  discountPrice?: string;
  listedNum?: number; // order count — "winning" signal
  warehouseInventoryNum?: number;
  totalVerifiedInventory?: number;
  categoryId?: string;
  threeCategoryName?: string;
  description?: string;
  deliveryCycle?: string;
}

export interface CjListV2Response {
  pageSize?: number;
  pageNumber?: number;
  totalRecords?: number;
  totalPages?: number;
  content?: { productList?: CjProductListItem[]; keyWord?: string }[];
}

export interface CjProductDetail {
  id: string;
  nameen?: string;
  sellprice?: string;
  bigimg?: string;
  description?: string;
  descriptionen?: string;
  category?: string;
  weight?: string;
  variantkeyen?: string;
  productimage?: string;
  productImage?: string;
  images?: string[];
  [key: string]: unknown;
}

export interface CjVariant {
  vid: string;
  pid: string;
  variantNameEn?: string;
  variantSku?: string;
  variantKey?: string;
  variantKeyEn?: string;
  variantSellPrice?: number | string;
  variantWeight?: number | string;
  variantLength?: number;
  variantWidth?: number;
  variantHeight?: number;
}

export interface CjInventory {
  totalInventory?: number;
  [key: string]: unknown;
}

export interface CjCreateOrderParams {
  orderNumber: string;
  shippingCountryCode: string;
  shippingCountry: string;
  shippingProvince?: string;
  shippingCity?: string;
  shippingAddress: string;
  shippingAddress2?: string;
  shippingCustomerName: string;
  shippingPhone?: string;
  shippingZip?: string;
  email?: string;
  remark?: string;
  payType?: 1 | 2 | 3;
  logisticName?: string;
  products: { vid: string; quantity: number }[];
}

export interface CjOrderDetail {
  orderId?: string;
  orderNumber?: string;
  orderStatus?: string;
  logisticsName?: string;
  trackingNumber?: string;
  trackNumber?: string;
  logisticsTrackNumber?: string;
  [key: string]: unknown;
}

// ---------- Product endpoints ----------

/**
 * Product List V2 — elasticsearch-backed search.
 * orderBy: 0=best match, 1=listing count (best sellers), 2=price,
 * 3=create time, 4=inventory.
 */
export async function cjListProductsV2(params: {
  keyword?: string;
  lv3categoryList?: string[];
  orderBy?: 0 | 1 | 2 | 3 | 4;
  page?: number;
  size?: number;
  countryCode?: string;
  withDescription?: boolean;
}): Promise<{ list: CjProductListItem[]; total: number }> {
  const q = new URLSearchParams();
  if (params.keyword) q.set("keyWord", params.keyword);
  for (const id of params.lv3categoryList ?? []) {
    q.append("lv3categoryList", id);
  }
  if (params.orderBy != null) q.set("orderBy", String(params.orderBy));
  q.set("page", String(params.page ?? 1));
  q.set("size", String(params.size ?? 20));
  if (params.countryCode) q.set("countryCode", params.countryCode);
  if (params.withDescription) q.append("features", "enable_description");
  const data = await cjFetch<CjListV2Response>(`/product/listV2?${q.toString()}`);
  const list = (data.content ?? []).flatMap((c) => c.productList ?? []);
  return { list, total: data.totalRecords ?? list.length };
}

export async function cjProductDetail(pid: string): Promise<CjProductDetail> {
  return cjFetch<CjProductDetail>(`/product/productDetail/query`, {
    method: "POST",
    body: JSON.stringify({ id: pid }),
  });
}

export async function cjProductVariants(pid: string): Promise<CjVariant[]> {
  return cjFetch<CjVariant[]>(`/product/variant/query?pid=${encodeURIComponent(pid)}`);
}

export async function cjProductComments(
  pid: string,
  opts?: { pageNum?: number; pageSize?: number },
): Promise<unknown> {
  const q = new URLSearchParams({
    pid,
    pageNum: String(opts?.pageNum ?? 1),
    pageSize: String(opts?.pageSize ?? 20),
  });
  return cjFetch<unknown>(`/product/productComments?${q.toString()}`);
}

export async function cjInventoryByPid(pid: string): Promise<CjInventory[]> {
  return cjFetch<CjInventory[]>(
    `/product/stock/getInventoryByPid?pid=${encodeURIComponent(pid)}`,
  );
}

// ---------- Order endpoints ----------

export async function cjCreateOrder(params: CjCreateOrderParams): Promise<{
  orderId?: string;
  orderNumber?: string;
  [key: string]: unknown;
}> {
  return cjFetch(`/shopping/order/createOrderV2`, {
    method: "POST",
    body: JSON.stringify({ payType: 3, platform: "custom", ...params }),
  });
}

export async function cjGetOrderDetail(orderId: string): Promise<CjOrderDetail> {
  return cjFetch<CjOrderDetail>(
    `/shopping/order/getOrderDetail?orderId=${encodeURIComponent(orderId)}`,
  );
}

export async function cjListOrders(page = 1, size = 20): Promise<unknown> {
  return cjFetch(`/shopping/order/list?pageNum=${page}&pageSize=${size}`);
}
