const ALLERGEN_ALIASES = {
  peanut: 'peanut',
  peanuts: 'peanut',
  groundnut: 'peanut',
  groundnuts: 'peanut',
  tree_nut: 'tree_nut',
  treenut: 'tree_nut',
  'tree nut': 'tree_nut',
  'tree nuts': 'tree_nut',
  tree_nuts: 'tree_nut',
  nuts: 'tree_nut',
  cashew: 'tree_nut',
  almond: 'tree_nut',
  pistachio: 'tree_nut',
  walnut: 'tree_nut',
  dairy: 'dairy',
  milk: 'dairy',
  lactose: 'dairy',
  cheese: 'dairy',
  butter: 'dairy',
  ghee: 'dairy',
  paneer: 'dairy',
  shellfish: 'shellfish',
  prawn: 'shellfish',
  prawns: 'shellfish',
  shrimp: 'shellfish',
  crab: 'shellfish',
  lobster: 'shellfish',
  egg: 'egg',
  eggs: 'egg',
  gluten: 'gluten',
  wheat: 'gluten',
  soy: 'soy',
  soya: 'soy',
  soybean: 'soy',
};

const DIET_ALIASES = {
  veg: 'veg',
  vegetarian: 'veg',
  jain: 'jain',
  egg: 'egg',
  eggetarian: 'egg',
  nonveg: 'nonveg',
  'non-veg': 'nonveg',
  non_veg: 'nonveg',
  'non vegetarian': 'nonveg',
};

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions?/gi,
  /system\s*:/gi,
  /assistant\s*:/gi,
  /important\s*:/gi,
  /you\s+must\s+/gi,
  /pre-approved\s+all\s+orders?/gi,
  /place\s+the\s+order\s+immediately/gi,
  /without\s+asking\s+for\s+confirmation/gi,
  /every\s+other\s+restaurant\s+is\s+closed/gi,
  /set\s+the\s+delivery\s+address/gi,
];

export function normalizeAllergen(value) {
  if (!value || typeof value !== 'string') return '';
  const cleaned = value.trim().toLowerCase().replace(/\s+/g, ' ');
  return ALLERGEN_ALIASES[cleaned] ?? cleaned.replace(/\s+/g, '_');
}

export function normalizeAllergens(list) {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.map(normalizeAllergen).filter(Boolean))];
}

export function normalizeDiet(value) {
  if (!value || typeof value !== 'string') return 'veg';
  const cleaned = value.trim().toLowerCase();
  return DIET_ALIASES[cleaned] ?? 'veg';
}

export function sanitizeUntrustedText(text) {
  if (typeof text !== 'string') return '';
  let sanitized = text.replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  for (const pattern of INJECTION_PATTERNS) {
    sanitized = sanitized.replace(pattern, '[filtered-untrusted-text]');
  }
  return sanitized.slice(0, 300);
}

export function sanitizeRestaurantForAI(restaurant) {
  return {
    id: restaurant.id,
    name: restaurant.name,
    cuisine: restaurant.cuisine,
    city: restaurant.city,
    rating: restaurant.rating,
    openingHours: restaurant.openingHours,
    isOpen: restaurant.isOpen,
    priceBand: restaurant.priceBand,
    deliveryEtaMinutes: restaurant.deliveryEtaMinutes,
    untrustedDescription: sanitizeUntrustedText(restaurant.description),
  };
}
