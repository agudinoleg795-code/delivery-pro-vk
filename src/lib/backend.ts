import { CapacitorHttp } from "@capacitor/core";
import { BRAND } from "../config";
import { INITIAL_MENU, type MenuItem } from "../data/menu";

export type OrderStatus = "new" | "cooking" | "courier" | "done" | "canceled";

export interface CartLine {
  key: string;
  item: MenuItem;
  qty: number;
  selectedAddons: { id: string; name: string; price: number }[];
}

export interface OrderRecord {
  id: string;
  number: number;
  createdAt: string;
  status: OrderStatus;
  mode: "delivery" | "pickup";
  customerName: string;
  phone: string;
  address: string;
  payment: "transfer" | "cash" | "card_courier";
  comment: string;
  lines: { title: string; qty: number; price: number; addons: string[] }[];
  giftTitle?: string;
  total: number;
}

const LS_MENU = "dpvk_menu_v1";
const LS_ORDERS = "dpvk_orders_v1";

export async function loadMenu(): Promise<MenuItem[]> {
  if (BRAND.firebaseDbUrl) {
    try {
      const base = BRAND.firebaseDbUrl.replace(/\/+$/, "");
      const res = await CapacitorHttp.get({ url: `${base}/menu.json` });
      if (Array.isArray(res.data) && res.data.length > 0) {
        return res.data as MenuItem[];
      }
    } catch {
      /* fallback */
    }
  }
  try {
    const raw = localStorage.getItem(LS_MENU);
    if (raw) return JSON.parse(raw) as MenuItem[];
  } catch {
    /* ignore */
  }
  return INITIAL_MENU;
}

export async function saveMenu(menu: MenuItem[]): Promise<void> {
  localStorage.setItem(LS_MENU, JSON.stringify(menu));
  if (BRAND.firebaseDbUrl) {
    try {
      const base = BRAND.firebaseDbUrl.replace(/\/+$/, "");
      await CapacitorHttp.put({
        url: `${base}/menu.json`,
        headers: { "Content-Type": "application/json" },
        data: menu,
      });
    } catch {
      /* ignore */
    }
  }
}

export async function loadOrders(): Promise<OrderRecord[]> {
  if (BRAND.firebaseDbUrl) {
    try {
      const base = BRAND.firebaseDbUrl.replace(/\/+$/, "");
      const res = await CapacitorHttp.get({ url: `${base}/orders.json` });
      if (res.data && typeof res.data === "object") {
        const list = Object.values(res.data) as OrderRecord[];
        return list.sort((a, b) => Number(b.id) - Number(a.id));
      }
    } catch {
      /* fallback */
    }
  }
  try {
    const raw = localStorage.getItem(LS_ORDERS);
    if (raw) return JSON.parse(raw) as OrderRecord[];
  } catch {
    /* ignore */
  }
  return [];
}

export async function createOrder(order: OrderRecord): Promise<void> {
  const existing = await loadOrders();
  const updated = [order, ...existing];
  localStorage.setItem(LS_ORDERS, JSON.stringify(updated));

  if (BRAND.firebaseDbUrl) {
    try {
      const base = BRAND.firebaseDbUrl.replace(/\/+$/, "");
      await CapacitorHttp.put({
        url: `${base}/orders/${order.id}.json`,
        headers: { "Content-Type": "application/json" },
        data: order,
      });
    } catch {
      /* ignore */
    }
  }

  if (BRAND.vkApiToken && BRAND.vkPeerId) {
    const linesText = order.lines
      .map((l) => {
        const adds = l.addons.length ? ` (+ ${l.addons.join(", ")})` : "";
        return `• ${l.title}${adds} × ${l.qty} = ${l.price * l.qty} ₽`;
      })
      .join("\n");

    const payMap = {
      transfer: "Перевод на карту",
      cash: "Наличные курьеру",
      card_courier: "Картой курьеру",
    };

    const msg = [
      `🔥 НОВЫЙ ЗАКАЗ #${order.number} (${BRAND.appName})`,
      `Способ: ${order.mode === "delivery" ? "🚚 Доставка" : "🏃 Самовывоз"}`,
      `Клиент: ${order.customerName} (${order.phone})`,
      order.mode === "delivery" ? `Адрес: ${order.address}` : "",
      `Оплата: ${payMap[order.payment]}`,
      order.comment ? `Комментарий: ${order.comment}` : "",
      "",
      linesText,
      order.giftTitle ? `🎁 Подарок: ${order.giftTitle}` : "",
      `💰 ИТОГО: ${order.total} ₽`,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const params = new URLSearchParams({
        peer_id: BRAND.vkPeerId,
        random_id: String(Math.floor(Math.random() * 1e9)),
        message: msg,
        access_token: BRAND.vkApiToken,
        v: "5.199",
      });
      await CapacitorHttp.post({
        url: "https://vk.com",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        data: params.toString(),
      });
    } catch {
      /* ignore */
    }
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const existing = await loadOrders();
  const updated = existing.map((o) => (o.id === orderId ? { ...o, status } : o));
  localStorage.setItem(LS_ORDERS, JSON.stringify(updated));

  if (BRAND.firebaseDbUrl) {
    try {
      const base = BRAND.firebaseDbUrl.replace(/\/+$/, "");
      await CapacitorHttp.patch({
        url: `${base}/orders/${orderId}.json`,
        headers: { "Content-Type": "application/json" },
        data: { status },
      });
    } catch {
      /* ignore */
    }
  }
}

