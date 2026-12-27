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

const PROMO_BANNERS = [
  {
    id: "p1",
    tag: "ХИТ НЕДЕЛИ",
    title: "Сет Огонь & Рис −20%",
    subtitle: "32 кусочка сочного лосося и угря",
    gradient: "linear-gradient(135deg, #ff4d00 0%, #991b1b 100%)",
    emoji: "🍣",
  },
  {
    id: "p2",
    tag: "ПОДАРОК",
    title: `Ролл в подарок от ${BRAND.giftThreshold} ₽`,
    subtitle: "Добавим автоматически при заказе",
    gradient: "linear-gradient(135deg, #d97706 0%, #7c2d12 100%)",
    emoji: "🎁",
  },
  {
    id: "p3",
    tag: "САМОВЫВОЗ",
    title: `Скидка −${BRAND.pickupDiscountPercent}% с собой`,
    subtitle: "Забирай горячим без ожидания курьера",
    gradient: "linear-gradient(135deg, #059669 0%, #064e3b 100%)",
    emoji: "🔥",
  },
];

function DishVisual({ item }: { item: MenuItem }) {
  const [imgError, setImgError] = useState(false);

  const catStyles: Record<
    string,
    { bg: string; emoji: string; glow: string }
  > = {
    Роллы: {
      bg: "linear-gradient(135deg, #2a1410 0%, #161822 55%, #3b180e 100%)",
      emoji: "🍣",
      glow: "rgba(255, 85, 0, 0.28)",
    },
    Пицца: {
      bg: "linear-gradient(135deg, #2e1a0c 0%, #161822 55%, #451a03 100%)",
      emoji: "🍕",
      glow: "rgba(245, 158, 11, 0.28)",
    },
    Сеты: {
      bg: "linear-gradient(135deg, #2b1018 0%, #161822 55%, #4c0519 100%)",
      emoji: "🍱",
      glow: "rgba(244, 63, 94, 0.28)",
    },
    Бургеры: {
      bg: "linear-gradient(135deg, #291d0e 0%, #161822 55%, #422006 100%)",
      emoji: "🍔",
      glow: "rgba(234, 179, 8, 0.28)",
    },
    Напитки: {
      bg: "linear-gradient(135deg, #0f232e 0%, #161822 55%, #083344 100%)",
      emoji: "🥤",
      glow: "rgba(6, 182, 212, 0.28)",
    },
  };

  const style = catStyles[item.category] || catStyles["Роллы"];

  if (!item.image || imgError) {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: style.bg,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        <div
          style={{
            width: "76px",
            height: "76px",
            borderRadius: "50%",
            background: style.glow,
            filter: "blur(18px)",
            position: "absolute",
          }}
        />
        <span style={{ fontSize: "54px", position: "relative", zIndex: 1 }}>
          {style.emoji}
        </span>
      </div>
    );
  }

  return (
    <img
      src={item.image}
      alt={item.title}
      onError={() => setImgError(true)}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        display: "block",
      }}
    />
  );
}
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

  const getDishCountInCart = (dishId: string) => {
    return cart
      .filter((c) => c.item.id === dishId)
      .reduce((sum, c) => sum + c.qty, 0);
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
    <div
      style={{
        minHeight: "100vh",
        color: "#fff",
        paddingBottom: totalCount > 0 && screen === "menu" ? "142px" : "92px",
      }}
    >
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 25,
          background: "rgba(11, 12, 16, 0.85)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          borderBottom: "1px solid rgba(255,255,255,0.07)",
          padding: "12px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "11px",
              background: "linear-gradient(135deg, #ff5500 0%, #dc2626 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "19px",
              boxShadow: "0 4px 14px rgba(255, 85, 0, 0.45)",
            }}
          >
            🔥
          </div>
          <div>
            <div style={{ fontSize: "17px", fontWeight: 900, lineHeight: 1.1 }}>
              {BRAND.appName}
            </div>
            <div style={{ fontSize: "10px", color: BRAND.accentColor, fontWeight: 800, marginTop: "2px" }}>
              {BRAND.tagline}
            </div>
          </div>
        </div>
        <button
          onClick={() => setScreen("admin")}
          style={{
            padding: "7px 11px",
            borderRadius: "10px",
            border: "1px solid rgba(255,255,255,0.12)",
            background: "rgba(255,255,255,0.05)",
            color: "#d1d5db",
            fontSize: "11px",
            fontWeight: 700,
          }}
        >
          ⚙️ Персонал
        </button>
      </header>

      {screen === "menu" && (
        <div style={{ padding: "14px 16px" }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Найти роллы, пиццу или сет..."
            style={{
              width: "100%",
              padding: "12px 14px",
              borderRadius: "14px",
              border: "1px solid rgba(255,255,255,0.09)",
              background: "rgba(255,255,255,0.05)",
              color: "#fff",
              fontSize: "13px",
              marginBottom: "14px",
            }}
          />

          {!search && (
            <div style={{ display: "flex", gap: "10px", overflowX: "auto", paddingBottom: "14px" }}>
              {PROMO_BANNERS.map((banner) => (
                <div
                  key={banner.id}
                  onClick={() => {
                    if (banner.id === "p1") setCategory("Сеты");
                    if (banner.id === "p3") {
                      setMode("pickup");
                      setScreen("cart");
                    }
                  }}
                  style={{
                    minWidth: "225px",
                    borderRadius: "16px",
                    background: banner.gradient,
                    padding: "14px",
                    position: "relative",
                    overflow: "hidden",
                    border: "1px solid rgba(255,255,255,0.15)",
                  }}
                >
                  <div style={{ display: "inline-block", background: "rgba(0,0,0,0.35)", padding: "3px 8px", borderRadius: "6px", fontSize: "9px", fontWeight: 900, marginBottom: "6px" }}>
                    {banner.tag}
                  </div>
                  <div style={{ fontSize: "15px", fontWeight: 900, lineHeight: 1.2, maxWidth: "155px" }}>
                    {banner.title}
                  </div>
                  <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.85)", marginTop: "4px", maxWidth: "155px" }}>
                    {banner.subtitle}
                  </div>
                  <div style={{ position: "absolute", right: "-4px", bottom: "-6px", fontSize: "48px", opacity: 0.9 }}>
                    {banner.emoji}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "14px" }}>
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  style={{
                    padding: "9px 16px",
                    borderRadius: "12px",
                    border: active ? "1px solid rgba(255, 85, 0, 0.8)" : "1px solid rgba(255,255,255,0.08)",
                    background: active ? "linear-gradient(135deg, #ff5500 0%, #e11d48 100%)" : "rgba(255,255,255,0.04)",
                    color: "#fff",
                    fontSize: "12px",
                    fontWeight: 800,
                    whiteSpace: "nowrap",
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <div style={{ display: "grid", gap: "14px" }}>
            {filteredMenu.map((item) => {
              const qtyInCart = getDishCountInCart(item.id);
              const simpleKey = `${item.id}:`;
              return (
                <div
                  key={item.id}
                  onClick={() => openDishModal(item)}
                  style={{
                    background: "linear-gradient(180deg, #181a24 0%, #12141c 100%)",
                    borderRadius: "18px",
                    overflow: "hidden",
                    border: qtyInCart > 0 ? "1px solid rgba(255, 85, 0, 0.55)" : "1px solid rgba(255,255,255,0.08)",
                    boxShadow: "0 10px 25px rgba(0,0,0,0.4)",
                    opacity: item.inStock ? 1 : 0.45,
                  }}
                >
                  <div style={{ position: "relative", height: "165px" }}>
                    <DishVisual item={item} />
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.15) 0%, rgba(18,20,28,0) 55%, rgba(18,20,28,0.95) 100%)" }} />
                    {item.badge && (
                      <span style={{ position: "absolute", top: "12px", left: "12px", background: "linear-gradient(135deg, #ff5500 0%, #dc2626 100%)", color: "#fff", fontSize: "10px", fontWeight: 900, padding: "5px 10px", borderRadius: "8px" }}>
                        🔥 {item.badge}
                      </span>
                    )}
                    <span style={{ position: "absolute", bottom: "10px", right: "12px", background: "rgba(0,0,0,0.65)", padding: "4px 9px", borderRadius: "8px", fontSize: "11px", fontWeight: 700, color: "#e5e7eb" }}>
                      {item.weight}
                    </span>
                  </div>

                  <div style={{ padding: "12px 14px 14px" }}>
                    <div style={{ fontSize: "16px", fontWeight: 900 }}>{item.title}</div>
                    <p style={{ fontSize: "12px", color: "#9ca3af", margin: "6px 0 14px", lineHeight: 1.45 }}>
                      {item.description}
                    </p>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <span style={{ fontSize: "19px", fontWeight: 900 }}>{item.price} ₽</span>
                        {item.oldPrice && (
                          <span style={{ fontSize: "13px", color: "#6b7280", textDecoration: "line-through", marginLeft: "7px" }}>
                            {item.oldPrice} ₽
                          </span>
                        )}
                      </div>

                      {qtyInCart > 0 && (!item.addons || item.addons.length === 0) ? (
                        <div onClick={(e) => e.stopPropagation()} style={{ display: "flex", alignItems: "center", gap: "10px", background: "rgba(255, 85, 0, 0.16)", border: `1px solid ${BRAND.accentColor}`, borderRadius: "12px", padding: "4px 8px" }}>
                          <button onClick={() => changeQty(simpleKey, -1)} style={{ width: "26px", height: "26px", borderRadius: "8px", border: "none", background: "rgba(0,0,0,0.45)", color: "#fff", fontWeight: 900 }}>−</button>
                          <span style={{ fontWeight: 900, fontSize: "14px" }}>{qtyInCart}</span>
                          <button onClick={() => changeQty(simpleKey, 1)} style={{ width: "26px", height: "26px", borderRadius: "8px", border: "none", background: BRAND.accentColor, color: "#fff", fontWeight: 900 }}>+</button>
                        </div>
                      ) : (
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
                            padding: "10px 16px",
                            borderRadius: "12px",
                            border: "none",
                            background: item.inStock ? "linear-gradient(135deg, #ff5500 0%, #e11d48 100%)" : "#374151",
                            color: "#fff",
                            fontSize: "13px",
                            fontWeight: 800,
                          }}
                        >
                          {item.inStock ? (qtyInCart > 0 ? `В корзине (${qtyInCart}) +` : "+ В корзину") : "Закончилось"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {screen === "cart" && (
        <div style={{ padding: "16px" }}>
          <h2 style={{ fontSize: "21px", fontWeight: 900, marginBottom: "14px" }}>
            Ваш заказ
          </h2>
          {cart.length === 0 ? (
            <div
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "18px",
                padding: "36px 20px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "44px", marginBottom: "10px" }}>🥢</div>
              <div style={{ fontSize: "16px", fontWeight: 800, marginBottom: "6px" }}>
                Пока тут пусто
              </div>
              <div style={{ color: "#9ca3af", fontSize: "13px", marginBottom: "18px" }}>
                Добавьте сочные роллы или горячую пиццу из меню
              </div>
              <button
                onClick={() => setScreen("menu")}
                style={{
                  padding: "12px 22px",
                  borderRadius: "12px",
                  border: "none",
                  background: "linear-gradient(135deg, #ff5500 0%, #e11d48 100%)",
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: "13px",
                }}
              >
                Перейти в меню
              </button>
            </div>
          ) : (
            <>
              <div
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: `1px solid ${hasGift ? "#22c55e" : "rgba(255, 85, 0, 0.5)"}`,
                  borderRadius: "14px",
                  padding: "12px 14px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ fontSize: "12px", fontWeight: 800, marginBottom: "8px" }}>
                  {hasGift
                    ? `🎁 Подарок разблокирован: ${BRAND.giftTitle}`
                    : `🎁 До подарка (${BRAND.giftTitle}) осталось ${leftForGift} ₽`}
                </div>
                <div style={{ height: "7px", background: "rgba(0,0,0,0.5)", borderRadius: "6px", overflow: "hidden" }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${Math.min(100, Math.round((afterDiscount / BRAND.giftThreshold) * 100))}%`,
                      background: hasGift ? "#22c55e" : "linear-gradient(90deg, #ff5500 0%, #f59e0b 100%)",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gap: "10px", marginBottom: "16px" }}>
                {cart.map((line) => {
                  const unitPrice = line.item.price + line.selectedAddons.reduce((s, a) => s + a.price, 0);
                  return (
                    <div
                      key={line.key}
                      style={{
                        background: "#151722",
                        border: "1px solid rgba(255,255,255,0.07)",
                        borderRadius: "14px",
                        padding: "12px 14px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: "14px" }}>{line.item.title}</div>
                        {line.selectedAddons.length > 0 && (
                          <div style={{ fontSize: "11px", color: BRAND.accentColor, marginTop: "2px" }}>
                            + {line.selectedAddons.map((a) => a.name).join(", ")}
                          </div>
                        )}
                        <div style={{ fontSize: "13px", color: "#e5e7eb", fontWeight: 700, marginTop: "4px" }}>
                          {unitPrice * line.qty} ₽
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <button onClick={() => changeQty(line.key, -1)} style={{ width: "30px", height: "30px", borderRadius: "9px", border: "none", background: "#0b0c10", color: "#fff", fontWeight: 900 }}>−</button>
                        <span style={{ fontWeight: 900, fontSize: "15px" }}>{line.qty}</span>
                        <button onClick={() => changeQty(line.key, 1)} style={{ width: "30px", height: "30px", borderRadius: "9px", border: "none", background: BRAND.accentColor, color: "#fff", fontWeight: 900 }}>+</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "8px",
                  marginBottom: "14px",
                  background: "#151722",
                  padding: "5px",
                  borderRadius: "14px",
                }}
              >
                <button
                  onClick={() => setMode("delivery")}
                  style={{
                    padding: "10px",
                    borderRadius: "10px",
                    border: "none",
                    background: mode === "delivery" ? "linear-gradient(135deg, #ff5500 0%, #e11d48 100%)" : "transparent",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: "12px",
                  }}
                >
                  🚚 Доставка
                </button>
                <button
                  onClick={() => setMode("pickup")}
                  style={{
                    padding: "10px",
                    borderRadius: "10px",
                    border: "none",
                    background: mode === "pickup" ? "linear-gradient(135deg, #ff5500 0%, #e11d48 100%)" : "transparent",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: "12px",
                  }}
                >
                  🏃 Самовывоз (−{BRAND.pickupDiscountPercent}%)
                </button>
              </div>

              <div style={{ display: "grid", gap: "10px", marginBottom: "16px" }}>
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ваше имя *"
                  style={{ padding: "13px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", background: "#151722", color: "#fff", fontSize: "13px" }}
                />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Телефон для связи *"
                  style={{ padding: "13px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", background: "#151722", color: "#fff", fontSize: "13px" }}
                />
                {mode === "delivery" && (
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Улица, дом, подъезд, квартира *"
                    style={{ padding: "13px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", background: "#151722", color: "#fff", fontSize: "13px" }}
                  />
                )}
                <select
                  value={payment}
                  onChange={(e) => setPayment(e.target.value as "transfer" | "cash" | "card_courier")}
                  style={{ padding: "13px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", background: "#151722", color: "#fff", fontSize: "13px" }}
                >
                  <option value="transfer">Перевод на карту при получении</option>
                  <option value="card_courier">Картой курьеру (терминал)</option>
                  <option value="cash">Наличными курьеру</option>
                </select>
                <input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Комментарий (приборы, код домофона)"
                  style={{ padding: "13px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", background: "#151722", color: "#fff", fontSize: "13px" }}
                />
              </div>

              <div style={{ background: "#151722", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px", padding: "14px", fontSize: "13px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <span style={{ color: "#9ca3af" }}>Сумма блюд:</span>
                  <span>{subtotal} ₽</span>
                </div>
                {pickupDiscount > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", color: "#22c55e", fontWeight: 700 }}>
                    <span>Скидка за самовывоз:</span>
                    <span>−{pickupDiscount} ₽</span>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                  <span style={{ color: "#9ca3af" }}>Доставка:</span>
                  <span style={{ color: deliveryFee === 0 ? "#22c55e" : "#fff" }}>
                    {deliveryFee === 0 ? "Бесплатно" : `${deliveryFee} ₽`}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "18px", fontWeight: 900, paddingTop: "8px", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                  <span>Итого:</span>
                  <span>{finalTotal} ₽</span>
                </div>
                <button
                  onClick={handleCheckout}
                  disabled={sending}
                  className="fire-glow"
                  style={{
                    width: "100%",
                    padding: "15px",
                    borderRadius: "14px",
                    border: "none",
                    background: "linear-gradient(135deg, #ff5500 0%, #e11d48 100%)",
                    color: "#fff",
                    fontSize: "15px",
                    fontWeight: 900,
                    marginTop: "14px",
                  }}
                >
                  {sending ? "Отправляем на кухню..." : `Оформить заказ · ${finalTotal} ₽`}
                </button>
              </div>
            </>
          )}
        </div>
      )}
      {screen === "orders" && (
        <div style={{ padding: "16px" }}>
          <h2 style={{ fontSize: "21px", fontWeight: 900, marginBottom: "14px" }}>
            Мои заказы
          </h2>
          {orders.length === 0 ? (
            <div
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "18px",
                padding: "36px 20px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "40px", marginBottom: "8px" }}>🛵</div>
              <div style={{ fontSize: "15px", fontWeight: 800, marginBottom: "4px" }}>
                Активных заказов пока нет
              </div>
              <div style={{ color: "#9ca3af", fontSize: "13px" }}>
                Здесь появится статус приготовления и доставки
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gap: "12px" }}>
              {orders.map((ord) => {
                const map = {
                  new: "⏳ Заказ принят — ожидает подтверждения",
                  cooking: "🔥 Повар уже готовит ваш заказ на кухне",
                  courier: "🛵 Курьер забрал заказ и едет к вам",
                  done: "✅ Заказ доставлен. Приятного аппетита!",
                  canceled: "❌ Заказ отменён",
                };
                return (
                  <div
                    key={ord.id}
                    style={{
                      background: "#151722",
                      borderRadius: "16px",
                      padding: "16px",
                      border: "1px solid rgba(255,255,255,0.08)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 900, fontSize: "16px", marginBottom: "8px" }}>
                      <span>Заказ #{ord.number}</span>
                      <span style={{ color: BRAND.accentColor }}>{ord.total} ₽</span>
                    </div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#22c55e", background: "rgba(34, 197, 94, 0.1)", padding: "8px 10px", borderRadius: "10px", marginBottom: "10px" }}>
                      {map[ord.status]}
                    </div>
                    <div style={{ fontSize: "12px", color: "#9ca3af", lineHeight: 1.4 }}>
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
        <div style={{ padding: "16px", display: "grid", gap: "14px" }}>
          <div
            style={{
              background: "linear-gradient(145deg, #1b1d29 0%, #12141c 100%)",
              borderRadius: "20px",
              padding: "20px",
              border: "1px solid rgba(255,255,255,0.09)",
              boxShadow: "0 12px 30px rgba(0,0,0,0.4)",
            }}
          >
            <div style={{ display: "inline-block", background: "rgba(255, 85, 0, 0.16)", color: BRAND.accentColor, padding: "4px 10px", borderRadius: "8px", fontSize: "10px", fontWeight: 900 }}>
              КОНТАКТЫ И ДОСТАВКА
            </div>
            <h2 style={{ fontSize: "24px", fontWeight: 900, margin: "8px 0 14px" }}>
              {BRAND.appName}
            </h2>

            <div style={{ display: "grid", gap: "10px", marginBottom: "18px" }}>
              <div style={{ background: "rgba(255,255,255,0.04)", padding: "11px 13px", borderRadius: "12px", fontSize: "13px", color: "#e5e7eb" }}>
                📍 {BRAND.address}
              </div>
              <div style={{ background: "rgba(255,255,255,0.04)", padding: "11px 13px", borderRadius: "12px", fontSize: "13px", color: "#e5e7eb" }}>
                🕒 {BRAND.workHours}
              </div>
              <div style={{ background: "rgba(34, 197, 94, 0.1)", border: "1px solid rgba(34, 197, 94, 0.25)", padding: "11px 13px", borderRadius: "12px", fontSize: "13px", color: "#86efac", fontWeight: 700 }}>
                🚚 Бесплатная доставка от {BRAND.freeDeliveryFrom} ₽
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <a
                href={`tel:${BRAND.phone}`}
                style={{
                  padding: "13px",
                  borderRadius: "12px",
                  background: "linear-gradient(135deg, #ff5500 0%, #e11d48 100%)",
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: "13px",
                  textAlign: "center",
                  textDecoration: "none",
                }}
              >
                📞 Позвонить
              </a>
              <button
                onClick={() => void Browser.open({ url: BRAND.vkGroupUrl })}
                style={{
                  padding: "13px",
                  borderRadius: "12px",
                  border: "1px solid rgba(255,255,255,0.18)",
                  background: "rgba(255,255,255,0.06)",
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: "13px",
                }}
              >
                💬 Группа ВК
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === "menu" && totalCount > 0 && (
        <div
          style={{
            position: "fixed",
            bottom: "76px",
            left: "16px",
            right: "16px",
            zIndex: 28,
          }}
        >
          <button
            onClick={() => setScreen("cart")}
            className="fire-glow"
            style={{
              width: "100%",
              padding: "14px 18px",
              borderRadius: "16px",
              border: "none",
              background: "linear-gradient(135deg, #ff5500 0%, #e11d48 100%)",
              color: "#fff",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontWeight: 900,
              fontSize: "14px",
            }}
          >
            <span style={{ background: "rgba(0,0,0,0.28)", padding: "4px 10px", borderRadius: "8px", fontSize: "12px" }}>
              {totalCount} шт.
            </span>
            <span>Перейти в корзину</span>
            <span>{finalTotal} ₽</span>
          </button>
        </div>
      )}

      {selectedDish && (
        <div
          onClick={() => setSelectedDish(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.8)",
            backdropFilter: "blur(6px)",
            zIndex: 50,
            display: "flex",
            alignItems: "flex-end",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              background: "#161822",
              borderTopLeftRadius: "24px",
              borderTopRightRadius: "24px",
              borderTop: "1px solid rgba(255,255,255,0.12)",
              padding: "20px 16px 26px",
            }}
          >
            <div style={{ width: "40px", height: "4px", background: "rgba(255,255,255,0.2)", borderRadius: "4px", margin: "0 auto 14px" }} />
            <div style={{ fontSize: "19px", fontWeight: 900, marginBottom: "6px" }}>{selectedDish.title}</div>
            <div style={{ fontSize: "13px", color: "#9ca3af", marginBottom: "16px", lineHeight: 1.4 }}>{selectedDish.description}</div>
            {selectedDish.addons && selectedDish.addons.length > 0 && (
              <div style={{ marginBottom: "16px" }}>
                <div style={{ fontSize: "11px", fontWeight: 900, marginBottom: "10px", color: BRAND.accentColor }}>
                  ДОБАВИТЬ К БЛЮДУ:
                </div>
                <div style={{ display: "grid", gap: "8px" }}>
                  {selectedDish.addons.map((ad) => {
                    const active = chosenAddons.includes(ad.id);
                    return (
                      <div
                        key={ad.id}
                        onClick={() => toggleAddon(ad.id)}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "11px 14px",
                          borderRadius: "12px",
                          background: active ? "rgba(255,85,0,0.18)" : "rgba(255,255,255,0.04)",
                          border: active ? `1px solid ${BRAND.accentColor}` : "1px solid rgba(255,255,255,0.08)",
                          fontSize: "13px",
                        }}
                      >
                        <span>{ad.name}</span>
                        <span style={{ fontWeight: 800, color: active ? "#fff" : "#9ca3af" }}>+{ad.price} ₽</span>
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
                padding: "15px",
                borderRadius: "14px",
                border: "none",
                background: "linear-gradient(135deg, #ff5500 0%, #e11d48 100%)",
                color: "#fff",
                fontWeight: 900,
                fontSize: "15px",
              }}
            >
              Добавить в корзину ·{" "}
              {selectedDish.price +
                (selectedDish.addons || [])
                  .filter((a) => chosenAddons.includes(a.id))
                  .reduce((s, a) => s + a.price, 0)}{" "}
              ₽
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
          background: "rgba(15, 17, 24, 0.94)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          borderTop: "1px solid rgba(255,255,255,0.08)",
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          padding: "8px 4px 10px",
          zIndex: 30,
        }}
      >
        {(
          [
            { id: "menu", label: "Меню", icon: "🍣" },
            { id: "cart", label: "Корзина", icon: "🛒", badge: totalCount > 0 ? totalCount : undefined },
            { id: "orders", label: "Заказы", icon: "🔥", badge: orders.length > 0 ? orders.length : undefined },
            { id: "info", label: "О нас", icon: "📍" },
          ] as const
        ).map((tabItem) => {
          const isActive = screen === tabItem.id;
          return (
            <button
              key={tabItem.id}
              onClick={() => setScreen(tabItem.id)}
              style={{
                position: "relative",
                background: "transparent",
                border: "none",
                color: isActive ? BRAND.accentColor : "#9ca3af",
                fontWeight: 800,
                fontSize: "11px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "3px",
              }}
            >
              <span style={{ fontSize: "18px", lineHeight: 1 }}>{tabItem.icon}</span>
              <span>{tabItem.label}</span>
              {"badge" in tabItem && tabItem.badge !== undefined && (
                <span
                  style={{
                    position: "absolute",
                    top: "-2px",
                    right: "22%",
                    background: "linear-gradient(135deg, #ff5500 0%, #e11d48 100%)",
                    color: "#fff",
                    fontSize: "10px",
                    fontWeight: 900,
                    minWidth: "17px",
                    height: "17px",
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "0 4px",
                  }}
                >
                  {tabItem.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
