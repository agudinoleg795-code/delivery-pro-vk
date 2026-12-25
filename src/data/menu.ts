export interface AddonItem {
  id: string;
  name: string;
  price: number;
  weight?: string;
}

export interface MenuItem {
  id: string;
  category: "Роллы" | "Пицца" | "Сеты" | "Бургеры" | "Напитки";
  title: string;
  description: string;
  price: number;
  oldPrice?: number;
  weight: string;
  badge?: "ХИТ" | "НОВИНКА" | "ОСТРЫЙ";
  image: string;
  inStock: boolean;
  addons?: AddonItem[];
}

export const DEFAULT_ADDONS: AddonItem[] = [
  { id: "cheese-crust", name: "Сырный бортик", price: 140, weight: "90 г" },
  { id: "extra-cheese", name: "Двойная моцарелла", price: 90, weight: "60 г" },
  { id: "jalapeno", name: "Халапеньо", price: 60, weight: "30 г" },
  { id: "teriyaki", name: "Соус Терияки", price: 45, weight: "40 г" },
  { id: "wasabi-ginger", name: "Имбирь + Васаби + Соевый", price: 50, weight: "80 г" },
];

export const INITIAL_MENU: MenuItem[] = [
  {
    id: "phila-lux",
    category: "Роллы",
    title: "Филадельфия Люкс XL",
    description: "Охлаждённый лосось, сливочный сыр Cremette, свежий огурец, рис премиум, нори.",
    price: 540,
    oldPrice: 620,
    weight: "280 г · 8 шт",
    badge: "ХИТ",
    image: "https://unsplash.com",
    inStock: true,
    addons: [DEFAULT_ADDONS[4], DEFAULT_ADDONS[3]],
  },
  {
    id: "dragon-fire",
    category: "Роллы",
    title: "Огненный Дракон",
    description: "Копчёный угорь, тигровая креветка темпура, авокадо, соус унаги, кунжут.",
    price: 590,
    weight: "270 г · 8 шт",
    badge: "НОВИНКА",
    image: "https://unsplash.com",
    inStock: true,
    addons: [DEFAULT_ADDONS[4], DEFAULT_ADDONS[3]],
  },
  {
    id: "pepperoni-grill",
    category: "Пицца",
    title: "Пепперони на углях 33 см",
    description: "Пикантная пепперони, тягучая моцарелла, фирменный томатный соус с базиликом.",
    price: 650,
    oldPrice: 740,
    weight: "640 г · 33 см",
    badge: "ХИТ",
    image: "https://unsplash.com",
    inStock: true,
    addons: [DEFAULT_ADDONS[0], DEFAULT_ADDONS[1], DEFAULT_ADDONS[2]],
  },
  {
    id: "four-cheese",
    category: "Пицца",
    title: "Четыре сыра Трюфель 33 см",
    description: "Моцарелла, дорблю, пармезан, чеддер, сливочный соус и капля трюфельного масла.",
    price: 690,
    weight: "610 г · 33 см",
    image: "https://unsplash.com",
    inStock: true,
    addons: [DEFAULT_ADDONS[0], DEFAULT_ADDONS[1]],
  },
  {
    id: "set-company",
    category: "Сеты",
    title: "Сет «Вечерний Огонь»",
    description: "Филадельфия Люкс, Запечённый с крабом, Калифорния с креветкой, Темпура чикен.",
    price: 1490,
    oldPrice: 1850,
    weight: "1080 г · 32 шт",
    badge: "ХИТ",
    image: "https://unsplash.com",
    inStock: true,
    addons: [DEFAULT_ADDONS[4], DEFAULT_ADDONS[3]],
  },
  {
    id: "black-burger",
    category: "Бургеры",
    title: "Двойной Смэш-Бургер BBQ",
    description: "Две мраморные котлеты на гриле, чеддер, хрустящий бекон, карамелизированный лук, соус BBQ.",
    price: 460,
    weight: "360 г",
    badge: "ОСТРЫЙ",
    image: "https://unsplash.com",
    inStock: true,
    addons: [DEFAULT_ADDONS[1], DEFAULT_ADDONS[2]],
  },
  {
    id: "berry-mors",
    category: "Напитки",
    title: "Морс Клюква-Брусника 0.5 л",
    description: "Натуральный домашний морс из северных ягод собственного приготовления.",
    price: 160,
    weight: "500 мл",
    image: "https://unsplash.com",
    inStock: true,
  },
];
