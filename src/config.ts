export interface BrandConfig {
  appName: string;
  tagline: string;
  city: string;
  accentColor: string;
  accentAlt: string;
  phone: string;
  phoneDisplay: string;
  address: string;
  workHours: string;
  vkGroupUrl: string;
  /** Настройки уведомлений о заказах во ВКонтакте */
  vkApiToken: string;
  vkPeerId: string;
  /** Бесплатный Firebase Realtime Database URL (например https://firebaseio.com) */
  firebaseDbUrl: string;
  /** PIN-код для входа в веб-админку повара/оператора */
  adminPin: string;
  /** Условия доставки и подарка */
  minOrderSum: number;
  deliveryPrice: number;
  freeDeliveryFrom: number;
  pickupDiscountPercent: number;
  giftThreshold: number;
  giftTitle: string;
}

export const BRAND: BrandConfig = {
  appName: "ОГОНЬ И РИС",
  tagline: "ГРИЛЬ · РОЛЛЫ · ПИЦЦА ЗА 45 МИНУТ",
  city: "Воронеж",
  accentColor: "#ff5500",
  accentAlt: "#ff9900",
  phone: "+79001234567",
  phoneDisplay: "+7 (900) 123-45-67",
  address: "г. Воронеж, ул. Плехановская, 28",
  workHours: "Ежедневно с 10:00 до 23:30",
  vkGroupUrl: "https://vk.com",
  vkApiToken: "",
  vkPeerId: "",
  firebaseDbUrl: "",
  adminPin: "1234",
  minOrderSum: 600,
  deliveryPrice: 150,
  freeDeliveryFrom: 1200,
  pickupDiscountPercent: 10,
  giftThreshold: 1500,
  giftTitle: "Ролл Калифорния в подарок (210 г)",
};
