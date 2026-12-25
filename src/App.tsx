import { Browser } from "@capacitor/browser";
import { useEffect, useState } from "react";
import { BRAND } from "./config";
import type { AddonItem, MenuItem } from "./data/menu";
import {
  createOrder,
  loadMenu,
  loadOrders,
  type CartLine,
  type OrderRecord,
} from "./lib/backend";
import { AdminPanel } from "./components/AdminPanel";

const CATEGORIES: ("Все" | MenuItem["category"])[] = [
  "Все",
  "Роллы",
  "Пицца",
  "Сеты",
  "Бургеры",
  "Напитки",
];

export default function App() {
  const [screen, setScreen] = useState<"menu" | "cart" | "orders" | "info" | "admin">("menu");
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [category, setCategory] = useState<"Все" | MenuItem["category"]>("Все");
  const [search, setSearch] = useState("");

  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [chosenAddons, setChosenAddons] = useState<string[]>([]);

  const [cart, setCart] = useState<CartLine[]>([]);
  const [mode, setMode] = useState<"delivery" | "pickup">("delivery");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState<"transfer" | "cash" | "card_courier">("transfer");
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);

  const refreshData = async () => {
    const [m, o] = await Promise.all([loadMenu(), loadOrders()]);
    setMenu(m);
    setOrders(o);
  };

  useEffect(() => {
    void refreshData();
  }, []);

  const openDishModal = (dish: MenuItem) => {
    if (!dish.inStock) return;
    setSelectedDish(dish);
    setChosenAddons([]);
  };

  const toggleAddon = (id: string) => {
    setChosenAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const addToCart = (dish: MenuItem, addonIds: string[] = []) => {
    const addonsObj: AddonItem[] = (dish.addons || []).filter((a) =>
      addonIds.includes(a.id)
    );
    const key = `${dish.id}:${addonIds.sort().join(",")}`;
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.key === key);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          key,
          item: dish,
          qty: 1,
          selectedAddons: addonsObj.map((a) => ({
            id: a.id,
            name: a.name,
            price: a.price,
          })),
        },
      ];
    });
    setSelectedDish(null);
  };

  const changeQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };
  const subtotal = cart.reduce((acc, line) => {
    const addonsSum = line.selectedAddons.reduce((s, a) => s + a.price, 0);
    return acc + (line.item.price + addonsSum) * line.qty;
  }, 0);

  const totalCount = cart.reduce((acc, l) => acc + l.qty, 0);
  const pickupDiscount =
    mode === "pickup" ? Math.round((subtotal * BRAND.pickupDiscountPercent) / 100) : 0;
  const afterDiscount = Math.max(0, subtotal - pickupDiscount);
  const deliveryFee =
    mode === "pickup" || afterDiscount >= BRAND.freeDeliveryFrom || subtotal === 0
      ? 0
      : BRAND.deliveryPrice;
  const finalTotal = afterDiscount + deliveryFee;

  const hasGift = afterDiscount >= BRAND.giftThreshold;
  const leftForGift = Math.max(0, BRAND.giftThreshold - afterDiscount);

  const handleCheckout = async () => {
    if (subtotal < BRAND.minOrderSum) {
      alert(`Минимальная сумма заказа — ${BRAND.minOrderSum} ₽`);
      return;
    }
    if (!customerName.trim() || !phone.trim()) {
      alert("Укажите ваше имя и телефон для связи");
      return;
    }
    if (mode === "delivery" && !address.trim()) {
      alert("Укажите адрес доставки");
      return;
    }

    setSending(true);
    try {
      const orderNum = Math.floor(100 + Math.random() * 900);
      const record: OrderRecord = {
        id: String(Date.now()),
        number: orderNum,
        createdAt: new Date().toLocaleTimeString("ru-RU", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        status: "new",
        mode,
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: mode === "delivery" ? address.trim() : "Самовывоз",
        payment,
        comment: comment.trim(),
        lines: cart.map((l) => ({
          title: l.item.title,
          qty: l.qty,
          price: l.item.price + l.selectedAddons.reduce((s, a) => s + a.price, 0),
          addons: l.selectedAddons.map((a) => a.name),
        })),
        giftTitle: hasGift ? BRAND.giftTitle : undefined,
        total: finalTotal,
      };
      await createOrder(record);
      setCart([]);
      setComment("");
      await refreshData();
      setScreen("orders");
    } finally {
      setSending(false);
    }
  };

  const filteredMenu = menu.filter((item) => {
    const matchCat = category === "Все" || item.category === category;
    const matchSearch =
      !search.trim() ||
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.description.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  if (screen === "admin") {
    return (
      <AdminPanel
        menu={menu}
        setMenu={setMenu}
        orders={orders}
        onRefreshOrders={() => void refreshData()}
        onClose={() => setScreen("menu")}
      />
    );
  }
  return (
    <div style={{ minHeight: "100vh", background: "#0b0c10", color: "#fff", paddingBottom: "84px" }}>
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 20,
          background: "rgba(11, 12, 16, 0.94)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          padding: "12px 14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <div style={{ fontSize: "17px", fontWeight: 900, letterSpacing: "0.4px" }}>
            {BRAND.appName}
          </div>
          <div style={{ fontSize: "10px", color: BRAND.accentColor, fontWeight: 800 }}>
            {BRAND.tagline}
          </div>
        </div>
        <button
          onClick={() => setScreen("admin")}
          style={{
            padding: "6px 10px",
            borderRadius: "8px",
            border: "1px solid rgba(255,255,255,0.14)",
            background: "#15171e",
            color: "#9ca3af",
            fontSize: "11px",
            fontWeight: 700,
          }}
        >
          Персонал
        </button>
      </header>

      {screen === "menu" && (
        <div style={{ padding: "12px 14px" }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск роллов, пиццы, сетов..."
            style={{
              width: "100%",
              padding: "11px 12px",
              borderRadius: "10px",
              border: "1px solid rgba(255,255,255,0.1)",
              background: "#15171e",
              color: "#fff",
              fontSize: "13px",
              marginBottom: "10px",
            }}
          />

          <div
            style={{
              display: "flex",
              gap: "8px",
              overflowX: "auto",
              paddingBottom: "10px",
              marginBottom: "6px",
            }}
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                style={{
                  padding: "7px 14px",
                  borderRadius: "20px",
                  border: "none",
                  background: category === cat ? BRAND.accentColor : "#15171e",
                  color: "#fff",
                  fontSize: "12px",
                  fontWeight: 800,
                  whiteSpace: "nowrap",
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gap: "12px" }}>
            {filteredMenu.map((item) => (
              <div
                key={item.id}
                onClick={() => openDishModal(item)}
                style={{
                  background: "#15171e",
                  borderRadius: "14px",
                  overflow: "hidden",
                  border: "1px solid rgba(255,255,255,0.07)",
                  opacity: item.inStock ? 1 : 0.45,
                }}
              >
                <div style={{ position: "relative", height: "155px" }}>
                  <img
                    src={item.image}
                    alt={item.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
                  {item.badge && (
                    <span
                      style={{
                        position: "absolute",
                        top: "10px",
                        left: "10px",
                        background: BRAND.accentColor,
                        color: "#fff",
                        fontSize: "10px",
                        fontWeight: 900,
                        padding: "4px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <div style={{ padding: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                    <div style={{ fontSize: "15px", fontWeight: 800 }}>{item.title}</div>
                    <div style={{ fontSize: "11px", color: "#9ca3af", whiteSpace: "nowrap" }}>
                      {item.weight}
                    </div>
                  </div>
                  <p style={{ fontSize: "12px", color: "#9ca3af", margin: "6px 0 10px", lineHeight: 1.4 }}>
                    {item.description}
                  </p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <span style={{ fontSize: "17px", fontWeight: 900 }}>{item.price} ₽</span>
                      {item.oldPrice && (
                        <span
                          style={{
                            fontSize: "12px",
                            color: "#6b7280",
                            textDecoration: "line-through",
                            marginLeft: "6px",
                          }}
                        >
                          {item.oldPrice} ₽
                        </span>
                      )}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (item.addons && item.addons.length > 0) {
                          openDishModal(item);
                        } else {
                          addToCart(item);
                        }
                      }}
                      style={{
                        padding: "8px 14px",
                        borderRadius: "10px",
                        border: "none",
                        background: item.inStock ? BRAND.accentColor : "#374151",
                        color: "#fff",
                        fontSize: "12px",
                        fontWeight: 800,
                      }}
                    >
                      {item.inStock ? "+ В корзину" : "Закончилось"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
                      {screen === "cart" && (
        <div style={{ padding: "14px" }}>
          <h2 style={{ fontSize: "19px", fontWeight: 900, marginBottom: "12px" }}>Корзина</h2>
          {cart.length === 0 ? (
            <div style={{ background: "#15171e", borderRadius: "14px", padding: "28px 16px", textAlign: "center", color: "#9ca3af", fontSize: "14px" }}>
              Корзина пуста. Выберите что-нибудь вкусное в меню!
            </div>
          ) : (
            <>
              <div style={{ background: "#15171e", border: `1px solid ${hasGift ? "#22c55e" : BRAND.accentColor}`, borderRadius: "12px", padding: "10px 12px", marginBottom: "12px" }}>
                <div style={{ fontSize: "12px", fontWeight: 800, marginBottom: "6px" }}>
                  {hasGift ? `🎁 Подарок разблокирован: ${BRAND.giftTitle}` : `🎁 До подарка (${BRAND.giftTitle}) осталось ${leftForGift} ₽`}
                </div>
                <div style={{ height: "6px", background: "#0b0c10", borderRadius: "6px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.min(100, Math.round((afterDiscount / BRAND.giftThreshold) * 100))}%`, background: hasGift ? "#22c55e" : BRAND.accentColor }} />
                </div>
              </div>

              <div style={{ display: "grid", gap: "8px", marginBottom: "14px" }}>
                {cart.map((line) => {
                  const unitPrice = line.item.price + line.selectedAddons.reduce((s, a) => s + a.price, 0);
                  return (
                    <div key={line.key} style={{ background: "#15171e", borderRadius: "12px", padding: "10px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: "13px" }}>{line.item.title}</div>
                        {line.selectedAddons.length > 0 && (
                          <div style={{ fontSize: "11px", color: BRAND.accentColor }}>+ {line.selectedAddons.map((a) => a.name).join(", ")}</div>
                        )}
                        <div style={{ fontSize: "12px", color: "#9ca3af", marginTop: "2px" }}>{unitPrice * line.qty} ₽</div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <button onClick={() => changeQty(line.key, -1)} style={{ width: "28px", height: "28px", borderRadius: "8px", border: "none", background: "#0b0c10", color: "#fff", fontWeight: 900 }}>−</button>
                        <span style={{ fontWeight: 800, fontSize: "14px" }}>{line.qty}</span>
                        <button onClick={() => changeQty(line.key, 1)} style={{ width: "28px", height: "28px", borderRadius: "8px", border: "none", background: BRAND.accentColor, color: "#fff", fontWeight: 900 }}>+</button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "12px" }}>
                <button onClick={() => setMode("delivery")} style={{ padding: "10px", borderRadius: "10px", border: "none", background: mode === "delivery" ? BRAND.accentColor : "#15171e", color: "#fff", fontWeight: 800, fontSize: "12px" }}>Доставка</button>
                <button onClick={() => setMode("pickup")} style={{ padding: "10px", borderRadius: "10px", border: "none", background: mode === "pickup" ? BRAND.accentColor : "#15171e", color: "#fff", fontWeight: 800, fontSize: "12px" }}>Самовывоз (−{BRAND.pickupDiscountPercent}%)</button>
              </div>

              <div style={{ display: "grid", gap: "8px", marginBottom: "14px" }}>
                <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Ваше имя *" style={{ padding: "11px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.12)", background: "#15171e", color: "#fff", fontSize: "13px" }} />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Телефон *" style={{ padding: "11px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.12)", background: "#15171e", color: "#fff", fontSize: "13px" }} />
                {mode === "delivery" && (
                  <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Улица, дом, подъезд, квартира *" style={{ padding: "11px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.12)", background: "#15171e", color: "#fff", fontSize: "13px" }} />
                )}
                <select value={payment} onChange={(e) => setPayment(e.target.value as "transfer" | "cash" | "card_courier")} style={{ padding: "11px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.12)", background: "#15171e", color: "#fff", fontSize: "13px" }}>
                  <option value="transfer">Перевод на карту при получении</option>
                  <option value="card_courier">Картой курьеру (терминал)</option>
                  <option value="cash">Наличными курьеру</option>
                </select>
                <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Комментарий к заказу (приборы, домофон)" style={{ padding: "11px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.12)", background: "#15171e", color: "#fff", fontSize: "13px" }} />
              </div>

              <div style={{ background: "#15171e", borderRadius: "12px", padding: "12px", marginBottom: "12px", fontSize: "13px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}><span style={{ color: "#9ca3af" }}>Блюда:</span><span>{subtotal} ₽</span></div>
                {pickupDiscount > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", color: "#22c55e" }}><span>Скидка за самовывоз:</span><span>−{pickupDiscount} ₽</span></div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}><span style={{ color: "#9ca3af" }}>Доставка:</span><span>{deliveryFee === 0 ? "Бесплатно" : `${deliveryFee} ₽`}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "16px", fontWeight: 900 }}><span>Итого к оплате:</span><span>{finalTotal} ₽</span></div>
                <button onClick={handleCheckout} disabled={sending} style={{ width: "100%", padding: "14px", borderRadius: "12px", border: "none", background: BRAND.accentColor, color: "#fff", fontSize: "15px", fontWeight: 900, marginTop: "10px" }}>
                  {sending ? "Отправка заказа..." : `Оформить заказ · ${finalTotal} ₽`}
                </button>
              </div>
            </>
          )}
        </div>
      )}


      {screen === "orders" && (
        <div style={{ padding: "14px" }}>
          <h2 style={{ fontSize: "19px", fontWeight: 900, marginBottom: "12px" }}>Мои заказы</h2>
          {orders.length === 0 ? (
            <div style={{ background: "#15171e", borderRadius: "14px", padding: "24px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>
              У вас пока нет активных заказов.
            </div>
          ) : (
            <div style={{ display: "grid", gap: "10px" }}>
              {orders.map((ord) => {
                const map = {
                  new: "Заказ принят — ожидает подтверждения",
                  cooking: "Повар уже готовит ваш заказ на кухне",
                  courier: "Курьер забрал заказ и едет к вам",
                  done: "Заказ доставлен. Приятного аппетита!",
                  canceled: "Заказ отменён",
                };
                return (
                  <div key={ord.id} style={{ background: "#15171e", borderRadius: "14px", padding: "14px", border: "1px solid rgba(255,255,255,0.08)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 900, marginBottom: "6px" }}>
                      <span>Заказ #{ord.number}</span>
                      <span style={{ color: BRAND.accentColor }}>{ord.total} ₽</span>
                    </div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#22c55e", marginBottom: "8px" }}>
                      {map[ord.status]}
                    </div>
                    <div style={{ fontSize: "12px", color: "#9ca3af" }}>
                      {ord.lines.map((l) => `${l.title} × ${l.qty}`).join(", ")}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {screen === "info" && (
        <div style={{ padding: "14px", display: "grid", gap: "12px" }}>
          <div style={{ background: "#15171e", borderRadius: "14px", padding: "16px" }}>
            <div style={{ fontSize: "11px", color: BRAND.accentColor, fontWeight: 800 }}>КОНТАКТЫ И ДОСТАВКА</div>
            <h2 style={{ fontSize: "20px", fontWeight: 900, margin: "4px 0 10px" }}>{BRAND.appName}</h2>
            <div style={{ fontSize: "13px", color: "#d1d5db", marginBottom: "6px" }}>📍 {BRAND.address}</div>
            <div style={{ fontSize: "13px", color: "#d1d5db", marginBottom: "6px" }}>🕒 {BRAND.workHours}</div>
            <div style={{ fontSize: "13px", color: "#d1d5db", marginBottom: "14px" }}>
              🚚 Бесплатная доставка от {BRAND.freeDeliveryFrom} ₽
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <a
                href={`tel:${BRAND.phone}`}
                style={{
                  padding: "11px",
                  borderRadius: "10px",
                  background: BRAND.accentColor,
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: "13px",
                  textAlign: "center",
                  textDecoration: "none",
                }}
              >
                Позвонить
              </a>
              <button
                onClick={() => void Browser.open({ url: BRAND.vkGroupUrl })}
                style={{
                  padding: "11px",
                  borderRadius: "10px",
                  border: `1px solid ${BRAND.accentColor}`,
                  background: "transparent",
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: "13px",
                }}
              >
                Группа ВК
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedDish && (
        <div
          onClick={() => setSelectedDish(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            zIndex: 50,
            display: "flex",
            alignItems: "flex-end",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              background: "#15171e",
              borderTopLeftRadius: "20px",
              borderTopRightRadius: "20px",
              padding: "16px",
            }}
          >
            <div style={{ fontSize: "17px", fontWeight: 900, marginBottom: "4px" }}>{selectedDish.title}</div>
            <div style={{ fontSize: "12px", color: "#9ca3af", marginBottom: "12px" }}>{selectedDish.description}</div>
            {selectedDish.addons && selectedDish.addons.length > 0 && (
              <div style={{ marginBottom: "14px" }}>
                <div style={{ fontSize: "12px", fontWeight: 800, marginBottom: "8px", color: BRAND.accentColor }}>
                  ДОБАВИТЬ К БЛЮДУ:
                </div>
                <div style={{ display: "grid", gap: "6px" }}>
                  {selectedDish.addons.map((ad) => {
                    const active = chosenAddons.includes(ad.id);
                    return (
                      <div
                        key={ad.id}
                        onClick={() => toggleAddon(ad.id)}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          padding: "9px 12px",
                          borderRadius: "10px",
                          background: active ? "rgba(255,85,0,0.18)" : "#0b0c10",
                          border: active ? `1px solid ${BRAND.accentColor}` : "1px solid rgba(255,255,255,0.08)",
                          fontSize: "13px",
                        }}
                      >
                        <span>{ad.name}</span>
                        <span style={{ fontWeight: 800 }}>+{ad.price} ₽</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <button
              onClick={() => addToCart(selectedDish, chosenAddons)}
              style={{
                width: "100%",
                padding: "13px",
                borderRadius: "12px",
                border: "none",
                background: BRAND.accentColor,
                color: "#fff",
                fontWeight: 900,
                fontSize: "14px",
              }}
            >
              Добавить в корзину
            </button>
          </div>
        </div>
      )}

      <nav
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          background: "#12141b",
          borderTop: "1px solid rgba(255,255,255,0.08)",
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          padding: "8px 4px",
          zIndex: 30,
        }}
      >
        {(
          [
            { id: "menu", label: "Меню" },
            { id: "cart", label: totalCount > 0 ? `Корзина (${totalCount})` : "Корзина" },
            { id: "orders", label: "Заказы" },
            { id: "info", label: "О нас" },
          ] as const
        ).map((tabItem) => (
          <button
            key={tabItem.id}
            onClick={() => setScreen(tabItem.id)}
            style={{
              background: "transparent",
              border: "none",
              color: screen === tabItem.id ? BRAND.accentColor : "#9ca3af",
              fontWeight: 800,
              fontSize: "12px",
              padding: "6px 0",
            }}
          >
            {tabItem.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
