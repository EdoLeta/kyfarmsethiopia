export type Plant = {
  id: string;
  name: string;
  category: "Vegetable" | "Herb" | "Fruit" | "Flower" | "Other";
  daysToMature: number;
  custom?: boolean;
};

export const BUILT_IN_PLANTS: Plant[] = [
  { id: "roma-tomato", name: "Roma Tomato", category: "Vegetable", daysToMature: 75 },
  { id: "cherry-tomato", name: "Cherry Tomato", category: "Vegetable", daysToMature: 65 },
  { id: "beefsteak-tomato", name: "Beefsteak Tomato", category: "Vegetable", daysToMature: 85 },
  { id: "spinach", name: "Spinach", category: "Vegetable", daysToMature: 40 },
  { id: "cabbage", name: "Cabbage", category: "Vegetable", daysToMature: 90 },
  { id: "jalapeno", name: "Jalapeño", category: "Vegetable", daysToMature: 70 },
  { id: "bell-pepper", name: "Bell Pepper", category: "Vegetable", daysToMature: 75 },
  { id: "lettuce", name: "Lettuce", category: "Vegetable", daysToMature: 30 },
  { id: "carrot", name: "Carrot", category: "Vegetable", daysToMature: 70 },
  { id: "beetroot", name: "Beetroot", category: "Vegetable", daysToMature: 60 },
  { id: "kale", name: "Kale", category: "Vegetable", daysToMature: 55 },
  { id: "green-onion", name: "Green Onion", category: "Vegetable", daysToMature: 20 },
  { id: "onion", name: "Onion", category: "Vegetable", daysToMature: 100 },
  { id: "garlic", name: "Garlic", category: "Vegetable", daysToMature: 90 },
  { id: "cucumber", name: "Cucumber", category: "Vegetable", daysToMature: 55 },
  { id: "zucchini", name: "Zucchini", category: "Vegetable", daysToMature: 50 },
  { id: "broccoli", name: "Broccoli", category: "Vegetable", daysToMature: 80 },
  { id: "cauliflower", name: "Cauliflower", category: "Vegetable", daysToMature: 85 },
  { id: "eggplant", name: "Eggplant", category: "Vegetable", daysToMature: 80 },
  { id: "sweet-potato", name: "Sweet Potato", category: "Vegetable", daysToMature: 110 },
  { id: "potato", name: "Potato", category: "Vegetable", daysToMature: 90 },
  { id: "basil", name: "Basil", category: "Herb", daysToMature: 25 },
  { id: "parsley", name: "Parsley", category: "Herb", daysToMature: 70 },
  { id: "cilantro", name: "Cilantro", category: "Herb", daysToMature: 45 },
  { id: "mint", name: "Mint", category: "Herb", daysToMature: 90 },
  { id: "rosemary", name: "Rosemary", category: "Herb", daysToMature: 80 },
  { id: "thyme", name: "Thyme", category: "Herb", daysToMature: 85 },
  { id: "chives", name: "Chives", category: "Herb", daysToMature: 60 },
  { id: "strawberry", name: "Strawberry", category: "Fruit", daysToMature: 90 },
  { id: "watermelon", name: "Watermelon", category: "Fruit", daysToMature: 80 },
  { id: "cantaloupe", name: "Cantaloupe", category: "Fruit", daysToMature: 85 },
  { id: "marigold", name: "Marigold", category: "Flower", daysToMature: 50 },
  { id: "sunflower", name: "Sunflower", category: "Flower", daysToMature: 70 },
];

const STORAGE_KEY = "ky-farms-custom-plants";

export function getCustomPlants(): Plant[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveCustomPlant(plant: Omit<Plant, "id" | "custom">): Plant {
  const newPlant: Plant = {
    ...plant,
    id: `custom-${Date.now()}`,
    custom: true,
  };
  const existing = getCustomPlants();
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...existing, newPlant]));
  return newPlant;
}

export function getAllPlants(): Plant[] {
  return [...BUILT_IN_PLANTS, ...getCustomPlants()];
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
