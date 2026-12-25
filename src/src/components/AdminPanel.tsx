import { useState } from "react";
import { BRAND } from "../config";
import type { MenuItem } from "../data/menu";
import {
  updateOrderStatus,
  saveMenu,
  type OrderRecord,
  type OrderStatus,
} from "../lib/backend";

interface AdminPanelProps {
  menu: MenuItem[];
  setMenu: (m: MenuItem[]) => void;
  orders: OrderRecord[];
  onRefreshOrders: () => void;
  onClose: () => void;
}

const STATUS_LABELS: Record<OrderStatus, { label: string; color: string }> = {
  new: { label: "НОВЫЙ", color: "#ff5500" },
  cooking: { label: "НА КУХНЕ", color: "#eab308" },
  courier: { label: "У КУРЬЕРА", color: "#3b82f6" },
  done: { label: "ВЫПОЛНЕН", color: "#22c55e" },
  canceled: { label: "ОТМЕНЁН", color: "#ef4444" },
};

export function AdminPanel({
  menu,
  setMenu,
  orders,
  onRefreshOrders,
  onClose,
}: AdminPanelProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [pinErr, setPinErr] = useState(false);
  const [section, setSection] = useState<"orders" | "menu">("orders");

  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<MenuItem["category"]>("Роллы");
  const [newPrice, setNewPrice] = useState("");
  const [newWeight, setNewWeight] = useState("250 г");
  const [newDesc, setNewDesc] = useState("");

  const handleUnlock = () => {
    if (pin.trim() === BRAND.adminPin) {
      setUnlocked(true);
      setPinErr(false);
    } else {
      setPinErr(true);
    }
  };

  const toggleStock = async (id: string) => {
    const updated = menu.map((item) =>
      item.id === id ? { ...item, inStock: !item.inStock } : item
    );
    setMenu(updated);
    await saveMenu(updated);
  };

  const handleAddDish = async () => {
    const priceNum = Number(newPrice);
    if (!newTitle.trim() || !priceNum) return;
    const dish: MenuItem = {
      id: `dish-${Date.now()}`,
      category: newCategory,
      title: newTitle.trim(),
      description: newDesc.trim() || "Фирменное блюдо от шеф-повара",
      price: priceNum,
      weight: newWeight.trim() || "250 г",
      badge: "НОВИНКА",
      image: "https://unsplash.com",
      inStock: true,
    };
    const updated = [dish, ...menu];
    setMenu(updated);
    await saveMenu(updated);
    setNewTitle("");
    setNewPrice("");
    setNewDesc("");
  };

  const changeStatus = async (id: string, st: OrderStatus) => {
    await updateOrderStatus(id, st);
    onRefreshOrders();
  };
  if (!unlocked) {
    return (
      <div style={{ padding: "24px 16px", maxWidth: "420px", margin: "0 auto" }}>
        <div
          style={{
            background: "#15171e",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "16px",
            padding: "20px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "12px", color: BRAND.accentColor, fontWeight: 800 }}>
            ПАНЕЛЬ УПРАВЛЕНИЯ ТОЧКОЙ
          </div>
          <h2 style={{ fontSize: "20px", margin: "6px 0 12px" }}>Вход для персонала</h2>
          <p style={{ fontSize: "13px", color: "#9ca3af", marginBottom: "14px" }}>
            Демо PIN-код по умолчанию: <b>{BRAND.adminPin}</b>
          </p>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Введите PIN-код"
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: "10px",
              border: pinErr ? "1px solid #ef4444" : "1px solid rgba(255,255,255,0.15)",
              background: "#0b0c10",
              color: "#fff",
              fontSize: "16px",
              textAlign: "center",
              letterSpacing: "4px",
              marginBottom: "12px",
            }}
          />
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              onClick={onClose}
              style={{
                flex: 1,
                padding: "12px",
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.15)",
                background: "transparent",
                color: "#fff",
                fontWeight: 700,
              }}
            >
              Назад
            </button>
            <button
              onClick={handleUnlock}
              style={{
                flex: 1,
                padding: "12px",
                borderRadius: "10px",
                border: "none",
                background: BRAND.accentColor,
                color: "#fff",
                fontWeight: 800,
              }}
            >
              Войти
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "14px 14px 90px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "14px",
        }}
      >
        <div>
          <div style={{ fontSize: "11px", color: BRAND.accentColor, fontWeight: 800 }}>
            АДМИН-ПАНЕЛЬ
          </div>
          <div style={{ fontSize: "18px", fontWeight: 800 }}>{BRAND.appName}</div>
        </div>
        <button
          onClick={onClose}
          style={{
            padding: "8px 12px",
            borderRadius: "8px",
            border: "1px solid rgba(255,255,255,0.18)",
            background: "#15171e",
            color: "#fff",
            fontSize: "12px",
            fontWeight: 700,
          }}
        >
          В витрину
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "14px" }}>
        <button
          onClick={() => setSection("orders")}
          style={{
            padding: "10px",
            borderRadius: "10px",
            border: "none",
            background: section === "orders" ? BRAND.accentColor : "#15171e",
            color: "#fff",
            fontWeight: 800,
            fontSize: "13px",
          }}
        >
          Заказы ({orders.length})
        </button>
        <button
          onClick={() => setSection("menu")}
          style={{
            padding: "10px",
            borderRadius: "10px",
            border: "none",
            background: section === "menu" ? BRAND.accentColor : "#15171e",
            color: "#fff",
            fontWeight: 800,
            fontSize: "13px",
          }}
        >
          Меню и стоп-лист
        </button>
      </div>
      {section === "orders" ? (
        <div style={{ display: "grid", gap: "10px" }}>
          {orders.length === 0 ? (
            <div
              style={{
                padding: "24px",
                textAlign: "center",
                background: "#15171e",
                borderRadius: "12px",
                color: "#9ca3af",
                fontSize: "13px",
              }}
            >
              Заказов пока нет. Оформите тестовый заказ в витрине — он сразу появится здесь и улетит в ВК!
            </div>
          ) : (
            orders.map((ord) => {
              const st = STATUS_LABELS[ord.status];
              return (
                <div
                  key={ord.id}
                  style={{
                    background: "#15171e",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: "12px",
                    padding: "12px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                    <span style={{ fontWeight: 800, fontSize: "15px" }}>
                      Заказ #{ord.number} · {ord.total} ₽
                    </span>
                    <span
                      style={{
                        background: st.color,
                        color: "#fff",
                        fontSize: "10px",
                        fontWeight: 800,
                        padding: "3px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      {st.label}
                    </span>
                  </div>
                  <div style={{ fontSize: "12px", color: "#d1d5db", marginBottom: "4px" }}>
                    {ord.customerName} · {ord.phone}
                  </div>
                  <div style={{ fontSize: "12px", color: "#9ca3af", marginBottom: "8px" }}>
                    {ord.mode === "delivery" ? `Доставка: ${ord.address}` : "Самовывоз из точки"}
                  </div>
                  <div
                    style={{
                      background: "#0b0c10",
                      padding: "8px",
                      borderRadius: "8px",
                      fontSize: "12px",
                      marginBottom: "8px",
                    }}
                  >
                    {ord.lines.map((l, idx) => (
                      <div key={idx} style={{ marginBottom: "2px" }}>
                        • {l.title} {l.addons.length ? `(+${l.addons.join(", ")})` : ""} × {l.qty}
                      </div>
                    ))}
                    {ord.giftTitle ? (
                      <div style={{ color: "#22c55e", fontWeight: 700, marginTop: "4px" }}>
                        🎁 {ord.giftTitle}
                      </div>
                    ) : null}
                  </div>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {(["cooking", "courier", "done"] as OrderStatus[]).map((nextSt) => (
                      <button
                        key={nextSt}
                        onClick={() => changeStatus(ord.id, nextSt)}
                        style={{
                          flex: 1,
                          padding: "7px 6px",
                          borderRadius: "8px",
                          border: "1px solid rgba(255,255,255,0.14)",
                          background: ord.status === nextSt ? STATUS_LABELS[nextSt].color : "#0b0c10",
                          color: "#fff",
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        {STATUS_LABELS[nextSt].label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gap: "12px" }}>
          <div
            style={{
              background: "#15171e",
              borderRadius: "12px",
              padding: "12px",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <div style={{ fontWeight: 800, fontSize: "13px", marginBottom: "8px" }}>
              + Добавить новое блюдо
            </div>
            <div style={{ display: "grid", gap: "8px" }}>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Название блюда (например: Ролл Лава)"
                style={{
                  padding: "9px",
                  borderRadius: "8px",
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "#0b0c10",
                  color: "#fff",
                  fontSize: "13px",
                }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px" }}>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as MenuItem["category"])}
                  style={{
                    padding: "9px",
                    borderRadius: "8px",
                    border: "1px solid rgba(255,255,255,0.12)",
                    background: "#0b0c10",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                >
                  <option value="Роллы">Роллы</option>
                  <option value="Пицца">Пицца</option>
                  <option value="Сеты">Сеты</option>
                  <option value="Бургеры">Бургеры</option>
                  <option value="Напитки">Напитки</option>
                </select>
                <input
                  type="number"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="Цена ₽"
                  style={{
                    padding: "9px",
                    borderRadius: "8px",
                    border: "1px solid rgba(255,255,255,0.12)",
                    background: "#0b0c10",
                    color: "#fff",
                    fontSize: "13px",
                  }}
                />
                <input
                  value={newWeight}
                  onChange={(e) => setNewWeight(e.target.value)}
                  placeholder="Вес"
                  style={{
                    padding: "9px",
                    borderRadius: "8px",
                    border: "1px solid rgba(255,255,255,0.12)",
                    background: "#0b0c10",
                    color: "#fff",
                    fontSize: "13px",
                  }}
                />
              </div>
              <button
                onClick={handleAddDish}
                style={{
                  padding: "10px",
                  borderRadius: "8px",
                  border: "none",
                  background: BRAND.accentColor,
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: "13px",
                }}
              >
                Добавить в меню
              </button>
            </div>
          </div>

          {menu.map((item) => (
            <div
              key={item.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#15171e",
                padding: "10px 12px",
                borderRadius: "10px",
                opacity: item.inStock ? 1 : 0.55,
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: "13px" }}>{item.title}</div>
                <div style={{ fontSize: "11px", color: "#9ca3af" }}>
                  {item.category} · {item.price} ₽
                </div>
              </div>
              <button
                onClick={() => toggleStock(item.id)}
                style={{
                  padding: "6px 10px",
                  borderRadius: "8px",
                  border: "none",
                  background: item.inStock ? "#22c55e" : "#ef4444",
                  color: "#fff",
                  fontSize: "11px",
                  fontWeight: 800,
                }}
              >
                {item.inStock ? "В наличии" : "Стоп-лист"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
