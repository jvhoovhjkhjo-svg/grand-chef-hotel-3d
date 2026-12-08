// Comprehensive Game Data: Ingredients, 20 Varieties of Food, Tool Upgrades (6 tiers each), and Hotel Upgrades (10 tiers + sub-upgrades)

export const INGREDIENTS = {
  bun: { id: 'bun', name: 'Artisan Bun', emoji: '🍞', color: 0xd99b52, station: 'pantry_bakery' },
  dough: { id: 'dough', name: 'Pastry Dough', emoji: '🥟', color: 0xf3e5ab, station: 'pantry_bakery' },
  rice: { id: 'rice', name: 'Jasmine Rice', emoji: '🍚', color: 0xfafafa, station: 'pantry_bakery' },
  pasta: { id: 'pasta', name: 'Fresh Pasta', emoji: '🍝', color: 0xf4d06f, station: 'pantry_bakery' },

  meat: { id: 'meat', name: 'Prime Beef', emoji: '🥩', color: 0xb8332a, station: 'pantry_protein' },
  chicken: { id: 'chicken', name: 'Poultry Fillet', emoji: '🍗', color: 0xf2b8a2, station: 'pantry_protein' },
  fish: { id: 'fish', name: 'Ocean Salmon', emoji: '🐟', color: 0xff7f66, station: 'pantry_protein' },
  egg: { id: 'egg', name: 'Farm Egg', emoji: '🥚', color: 0xfff3d6, station: 'pantry_protein' },

  tomato: { id: 'tomato', name: 'Vine Tomato', emoji: '🍅', color: 0xe63946, station: 'pantry_produce' },
  lettuce: { id: 'lettuce', name: 'Crisp Greens', emoji: '🥬', color: 0x52b788, station: 'pantry_produce' },
  potato: { id: 'potato', name: 'Gold Potato', emoji: '🥔', color: 0xc9a26b, station: 'pantry_produce' },
  fruit: { id: 'fruit', name: 'Tropical Berries', emoji: '🍓', color: 0xd90429, station: 'pantry_produce' },

  cheese: { id: 'cheese', name: 'Aged Cheddar', emoji: '🧀', color: 0xffbe0b, station: 'pantry_dairy' },
  choc: { id: 'choc', name: 'Belgian Cocoa', emoji: '🍫', color: 0x582f0e, station: 'pantry_dairy' },
  coffee_bean: { id: 'coffee_bean', name: 'Roast Espresso', emoji: '☕', color: 0x3b2219, station: 'pantry_dairy' },
  spice: { id: 'spice', name: 'Royal Masala', emoji: '🌶️', color: 0xd8572a, station: 'pantry_dairy' }
};

// Transformed intermediate items
export const PROCESSED = {
  chopped_meat: { id: 'chopped_meat', name: 'Minced Patty', emoji: '🥩🔪', color: 0xa42424 },
  cooked_meat: { id: 'cooked_meat', name: 'Grilled Steak/Patty', emoji: '🍖', color: 0x6b3022 },
  chopped_chicken: { id: 'chopped_chicken', name: 'Diced Chicken', emoji: '🍗🔪', color: 0xe6a58e },
  fried_chicken: { id: 'fried_chicken', name: 'Crispy Golden Chicken', emoji: '🍗✨', color: 0xd97724 },
  cooked_chicken: { id: 'cooked_chicken', name: 'Spiced Roast Chicken', emoji: '🍛', color: 0xc96428 },
  chopped_fish: { id: 'chopped_fish', name: 'Sashimi Cut', emoji: '🍣', color: 0xff6b52 },
  fried_fish: { id: 'fried_fish', name: 'Battered Fish Fillet', emoji: '🐠✨', color: 0xdea03c },
  cooked_fish: { id: 'cooked_fish', name: 'Seared Salmon', emoji: '🐟🔥', color: 0xe07a5f },
  cooked_egg: { id: 'cooked_egg', name: 'Sunny Omelette', emoji: '🍳', color: 0xffd166 },
  chopped_tomato: { id: 'chopped_tomato', name: 'Tomato Sauce/Slice', emoji: '🍅🔪', color: 0xd62828 },
  tomato_soup_pot: { id: 'tomato_soup_pot', name: 'Simmered Bisque', emoji: '🍲', color: 0xe84a36 },
  chopped_lettuce: { id: 'chopped_lettuce', name: 'Shredded Salad', emoji: '🥗', color: 0x40916c },
  chopped_potato: { id: 'chopped_potato', name: 'Cut Fries', emoji: '🥔🔪', color: 0xe9c46a },
  fried_potato: { id: 'fried_potato', name: 'Golden French Fries', emoji: '🍟', color: 0xf4a261 },
  cooked_rice: { id: 'cooked_rice', name: 'Steamed Rice', emoji: '🍚✨', color: 0xffffff },
  cooked_pasta: { id: 'cooked_pasta', name: 'Al Dente Pasta', emoji: '🍝🔥', color: 0xf9c74f },
  chopped_fruit: { id: 'chopped_fruit', name: 'Sliced Fruit', emoji: '🍓🔪', color: 0xff4d6d },
  baked_dough: { id: 'baked_dough', name: 'Golden Croissant', emoji: '🥐', color: 0xd48c46 }
};

// Processing rules at stations:
// stationType: 'chop' | 'grill' | 'fryer' | 'oven' | 'drink'
export const STATION_PROCESSES = {
  chop: {
    meat: 'chopped_meat',
    chicken: 'chopped_chicken',
    fish: 'chopped_fish',
    tomato: 'chopped_tomato',
    lettuce: 'chopped_lettuce',
    potato: 'chopped_potato',
    fruit: 'chopped_fruit'
  },
  grill: {
    chopped_meat: 'cooked_meat',
    meat: 'cooked_meat',
    chopped_chicken: 'cooked_chicken',
    chicken: 'cooked_chicken',
    fish: 'cooked_fish',
    chopped_fish: 'cooked_fish',
    egg: 'cooked_egg',
    rice: 'cooked_rice',
    pasta: 'cooked_pasta',
    chopped_tomato: 'tomato_soup_pot'
  },
  fryer: {
    chopped_potato: 'fried_potato',
    potato: 'fried_potato',
    chopped_chicken: 'fried_chicken',
    chicken: 'fried_chicken',
    chopped_fish: 'fried_fish',
    fish: 'fried_fish'
  }
};

// 20 Distinct Varieties of Gourmet Hotel Dishes!
// Unlocked progressively as Hotel Star Tier rises OR unlocked in the Recipe Menu!
export const RECIPES = [
  // STARTER HOTEL MENU (Unlocked at Hotel Level 1)
  {
    id: 'classic_burger',
    name: 'Classic Hotel Burger',
    emoji: '🍔',
    category: 'Grill & Buns',
    minHotelLevel: 1,
    unlockCost: 0,
    price: 38,
    color: 0xd9822b,
    accentColor: 0x52b788,
    shape: 'burger',
    components: ['bun', 'cooked_meat'],
    guide: 'Bun + Grilled Beef (Grill Prime Beef) -> Plate'
  },
  {
    id: 'french_fries',
    name: 'Truffle Golden Fries',
    emoji: '🍟',
    category: 'Sides & Snacks',
    minHotelLevel: 1,
    unlockCost: 0,
    price: 26,
    color: 0xf4a261,
    accentColor: 0xe63946,
    shape: 'fries',
    components: ['fried_potato'],
    guide: 'Chop Potato -> Deep Fry -> Plate'
  },
  {
    id: 'garden_salad',
    name: 'Fresh Garden Salad',
    emoji: '🥗',
    category: 'Healthy & Fresh',
    minHotelLevel: 1,
    unlockCost: 0,
    price: 30,
    color: 0x52b788,
    accentColor: 0xe63946,
    shape: 'bowl',
    components: ['chopped_lettuce', 'chopped_tomato'],
    guide: 'Chop Greens + Chop Tomato -> Combine on Plate'
  },
  {
    id: 'espresso_latte',
    name: 'Velvet Caramel Latte',
    emoji: '☕',
    category: 'Cafe & Drinks',
    minHotelLevel: 1,
    unlockCost: 0,
    price: 24,
    color: 0x6f4e37,
    accentColor: 0xfff3d6,
    shape: 'cup',
    stationBake: 'drink',
    components: ['coffee_bean'],
    guide: 'Take Roast Espresso -> Brew at Drink Bar -> Plate'
  },

  // BOUTIQUE INN MENU (Hotel Level 2+)
  {
    id: 'royal_cheeseburger',
    name: 'Royal Double Cheeseburger',
    emoji: '🍔🧀',
    category: 'Grill & Buns',
    minHotelLevel: 1,
    unlockCost: 60,
    price: 58,
    color: 0xe09f3e,
    accentColor: 0xffbe0b,
    shape: 'burger_tall',
    components: ['bun', 'cooked_meat', 'cheese', 'chopped_lettuce'],
    guide: 'Bun + Grilled Beef + Cheese + Chopped Greens -> Plate'
  },
  {
    id: 'sunny_breakfast',
    name: 'Grand Hotel Breakfast',
    emoji: '🍳',
    category: 'Morning Classics',
    minHotelLevel: 1,
    unlockCost: 50,
    price: 44,
    color: 0xffd166,
    accentColor: 0xd99b52,
    shape: 'plate_flat',
    components: ['cooked_egg', 'bun'],
    guide: 'Grill Egg + Artisan Bun -> Combine on Plate'
  },
  {
    id: 'crispy_fried_chicken',
    name: 'Crispy Chicken Bucket',
    emoji: '🍗',
    category: 'Crispy & Fried',
    minHotelLevel: 2,
    unlockCost: 85,
    price: 52,
    color: 0xd97724,
    accentColor: 0xfafafa,
    shape: 'bucket',
    components: ['fried_chicken', 'spice'],
    guide: 'Deep Fry Chicken + Royal Masala -> Plate'
  },
  {
    id: 'tomato_bisque',
    name: 'Creamy Tomato Bisque',
    emoji: '🍲',
    category: 'Soups & Warmers',
    minHotelLevel: 2,
    unlockCost: 80,
    price: 48,
    color: 0xe63946,
    accentColor: 0xffbe0b,
    shape: 'bowl',
    components: ['tomato_soup_pot', 'cheese'],
    guide: 'Chop Tomato -> Simmer on Grill + Cheese -> Plate'
  },

  // CITY HOTEL MENU (Hotel Level 3+)
  {
    id: 'margherita_pizza',
    name: 'Wood-Fired Margherita Pizza',
    emoji: '🍕',
    category: 'Brick Oven',
    minHotelLevel: 2,
    unlockCost: 130,
    price: 72,
    color: 0xe76f51,
    accentColor: 0xffbe0b,
    shape: 'pizza',
    stationBake: 'oven',
    components: ['dough', 'chopped_tomato', 'cheese'],
    guide: 'Assemble Dough + Chopped Tomato + Cheese on Plate -> Bake in Brick Oven!'
  },
  {
    id: 'pepperoni_feast_pizza',
    name: 'Supreme Meat-Lovers Pizza',
    emoji: '🍕🥩',
    category: 'Brick Oven',
    minHotelLevel: 3,
    unlockCost: 180,
    price: 92,
    color: 0xc1121f,
    accentColor: 0xffbe0b,
    shape: 'pizza',
    stationBake: 'oven',
    components: ['dough', 'chopped_tomato', 'cheese', 'cooked_meat'],
    guide: 'Dough + Chopped Tomato + Cheese + Grilled Beef -> Bake in Brick Oven!'
  },
  {
    id: 'salmon_nigiri',
    name: 'Imperial Salmon Sushi',
    emoji: '🍣',
    category: 'Asian Fusion',
    minHotelLevel: 3,
    unlockCost: 160,
    price: 78,
    color: 0xff7f66,
    accentColor: 0xfafafa,
    shape: 'sushi',
    components: ['cooked_rice', 'chopped_fish'],
    guide: 'Steamed Rice (Grill Rice) + Sashimi Cut (Chop Salmon) -> Plate'
  },
  {
    id: 'tropical_smoothie',
    name: 'Berry Paradise Smoothie',
    emoji: '🍹',
    category: 'Cafe & Drinks',
    minHotelLevel: 2,
    unlockCost: 95,
    price: 46,
    color: 0xd90429,
    accentColor: 0x52b788,
    shape: 'cup',
    stationBake: 'drink',
    components: ['chopped_fruit'],
    guide: 'Chop Tropical Berries -> Blend at Drink Bar -> Plate'
  },

  // RESORT & PALACE MENU (Hotel Level 4+)
  {
    id: 'spaghetti_bolognese',
    name: 'Tuscany Pasta Bolognese',
    emoji: '🍝',
    category: 'Italian Cuisine',
    minHotelLevel: 3,
    unlockCost: 200,
    price: 86,
    color: 0xf4d06f,
    accentColor: 0xd62828,
    shape: 'bowl',
    components: ['cooked_pasta', 'tomato_soup_pot', 'cooked_meat'],
    guide: 'Cooked Pasta + Simmered Tomato + Grilled Beef -> Plate'
  },
  {
    id: 'fish_and_chips',
    name: 'Harbor Fish & Chips',
    emoji: '🐟🍟',
    category: 'Crispy & Fried',
    minHotelLevel: 3,
    unlockCost: 190,
    price: 82,
    color: 0xdea03c,
    accentColor: 0xf4a261,
    shape: 'plate_flat',
    components: ['fried_fish', 'fried_potato'],
    guide: 'Deep Fried Salmon + Deep Fried Potato -> Plate'
  },
  {
    id: 'royal_biryani',
    name: 'Royal Malabar Biryani',
    emoji: '🍛',
    category: 'Signature Curry',
    minHotelLevel: 4,
    unlockCost: 260,
    price: 108,
    color: 0xf4a261,
    accentColor: 0xd8572a,
    shape: 'bowl',
    components: ['cooked_rice', 'cooked_chicken', 'spice', 'cooked_egg'],
    guide: 'Steamed Rice + Roast Chicken + Royal Masala + Cooked Egg -> Plate'
  },
  {
    id: 'butter_croissant',
    name: 'Parisian Gold Croissant',
    emoji: '🥐',
    category: 'Bakery & Desserts',
    minHotelLevel: 3,
    unlockCost: 150,
    price: 62,
    color: 0xd48c46,
    accentColor: 0xffbe0b,
    shape: 'croissant',
    stationBake: 'oven',
    components: ['dough', 'egg'],
    guide: 'Dough + Farm Egg on Plate -> Bake in Brick Oven!'
  },

  // 5-STAR MICHELIN LUXURY MENU (Hotel Level 5+)
  {
    id: 'steak_frites',
    name: 'Wagyu Steak & Gold Fries',
    emoji: '🥩✨',
    category: '5-Star Mains',
    minHotelLevel: 4,
    unlockCost: 320,
    price: 125,
    color: 0x6b3022,
    accentColor: 0xf4a261,
    shape: 'steak',
    components: ['cooked_meat', 'fried_potato', 'spice'],
    guide: 'Grilled Prime Beef + Golden Fries + Royal Masala -> Plate'
  },
  {
    id: 'glazed_salmon',
    name: 'Herb Seared King Salmon',
    emoji: '🐟🍋',
    category: '5-Star Mains',
    minHotelLevel: 5,
    unlockCost: 350,
    price: 132,
    color: 0xe07a5f,
    accentColor: 0x52b788,
    shape: 'steak',
    components: ['cooked_fish', 'chopped_lettuce', 'spice'],
    guide: 'Seared Salmon + Shredded Greens + Royal Masala -> Plate'
  },
  {
    id: 'choco_lava_cake',
    name: 'Molten Belgian Lava Cake',
    emoji: '🍫🎂',
    category: 'Bakery & Desserts',
    minHotelLevel: 4,
    unlockCost: 290,
    price: 115,
    color: 0x4a2511,
    accentColor: 0xd90429,
    shape: 'cake',
    stationBake: 'oven',
    components: ['dough', 'choc', 'egg'],
    guide: 'Dough + Belgian Cocoa + Egg on Plate -> Bake in Brick Oven!'
  },
  {
    id: 'berry_cheesecake',
    name: 'Imperial Berry Cheesecake',
    emoji: '🍰',
    category: 'Bakery & Desserts',
    minHotelLevel: 5,
    unlockCost: 380,
    price: 145,
    color: 0xfff3d6,
    accentColor: 0xd90429,
    shape: 'cake',
    stationBake: 'oven',
    components: ['dough', 'cheese', 'chopped_fruit'],
    guide: 'Dough + Aged Cheddar/Cream + Sliced Berries -> Bake in Brick Oven!'
  }
];

// 10 Tiers of Grand Hotel Prestige Upgrades!
export const HOTEL_TIERS = [
  {
    level: 1,
    name: 'Roadside Diner',
    stars: '⭐',
    cost: 0,
    tables: 2,
    tipMultiplier: 1.0,
    patienceBonus: 0,
    wallColor: 0x4a5568,
    floorColor1: 0xd8cfc4,
    floorColor2: 0xbcb0a2,
    accentColor: 0xe07a5f,
    desc: 'Humble cozy kitchen with 2 dining tables.'
  },
  {
    level: 2,
    name: 'Cozy Bistro Inn',
    stars: '⭐✨',
    cost: 180,
    tables: 3,
    tipMultiplier: 1.15,
    patienceBonus: 4,
    wallColor: 0x3d5a80,
    floorColor1: 0xe6ccb2,
    floorColor2: 0xddb892,
    accentColor: 0xf4a261,
    desc: 'Adds Table #3, warm bistro wood floors, +15% guest tips!'
  },
  {
    level: 3,
    name: 'Urban Boutique Hotel',
    stars: '⭐⭐',
    cost: 420,
    tables: 4,
    tipMultiplier: 1.3,
    patienceBonus: 8,
    wallColor: 0x2b4c59,
    floorColor1: 0xe5e5e5,
    floorColor2: 0xcfd8dc,
    accentColor: 0x2a9d8f,
    desc: 'Adds Table #4, sleek marble tiles, potted palms & +30% tips!'
  },
  {
    level: 4,
    name: 'Seaside Resort Hotel',
    stars: '⭐⭐✨',
    cost: 800,
    tables: 5,
    tipMultiplier: 1.5,
    patienceBonus: 12,
    wallColor: 0x1d4e89,
    floorColor1: 0xfaf3dd,
    floorColor2: 0xc8d5b9,
    accentColor: 0x00b4d8,
    desc: 'Adds Table #5, tropical resort vibes, chandelier & +50% tips!'
  },
  {
    level: 5,
    name: 'Grand Heritage Hotel',
    stars: '⭐⭐⭐',
    cost: 1400,
    tables: 6,
    tipMultiplier: 1.75,
    patienceBonus: 16,
    wallColor: 0x5c2a3e,
    floorColor1: 0xf3e9dc,
    floorColor2: 0xd4a373,
    accentColor: 0xe9c46a,
    desc: 'Adds Table #6, velvet crimson walls, red VIP carpet & +75% tips!'
  },
  {
    level: 6,
    name: 'Sapphire Sky Tower',
    stars: '⭐⭐⭐✨',
    cost: 2300,
    tables: 7,
    tipMultiplier: 2.05,
    patienceBonus: 20,
    wallColor: 0x1b263b,
    floorColor1: 0xe0fbfc,
    floorColor2: 0x98c1d9,
    accentColor: 0x4cc9f0,
    desc: 'Adds Table #7, sapphire lounge pillars, fountain & +105% tips!'
  },
  {
    level: 7,
    name: 'Royal Palace Hotel',
    stars: '⭐⭐⭐⭐',
    cost: 3600,
    tables: 8,
    tipMultiplier: 2.4,
    patienceBonus: 25,
    wallColor: 0x3c1642,
    floorColor1: 0xfff8e7,
    floorColor2: 0xe6c875,
    accentColor: 0xffbe0b,
    desc: 'Full 8 Luxury Tables, royal purple & gold trim, +140% tips!'
  },
  {
    level: 8,
    name: 'Emerald Crown Resort',
    stars: '⭐⭐⭐⭐✨',
    cost: 5500,
    tables: 8,
    tipMultiplier: 2.85,
    patienceBonus: 30,
    wallColor: 0x14452f,
    floorColor1: 0xf4f9f4,
    floorColor2: 0xa3d9b1,
    accentColor: 0xffd166,
    desc: 'Emerald marble sanctuary, golden statues & +185% tips!'
  },
  {
    level: 9,
    name: 'Diamond Michelin Palace',
    stars: '⭐⭐⭐⭐⭐',
    cost: 8500,
    tables: 8,
    tipMultiplier: 3.4,
    patienceBonus: 36,
    wallColor: 0x22223b,
    floorColor1: 0xffffff,
    floorColor2: 0xd8e2dc,
    accentColor: 0xffafcc,
    desc: '5-Star Michelin prestige! Diamond chandeliers & +240% tips!'
  },
  {
    level: 10,
    name: 'Celestial Grand Empire',
    stars: '👑⭐⭐⭐⭐⭐👑',
    cost: 14000,
    tables: 8,
    tipMultiplier: 4.25,
    patienceBonus: 45,
    wallColor: 0x10002b,
    floorColor1: 0xfffdf7,
    floorColor2: 0xf7d070,
    accentColor: 0xffd700,
    desc: 'Ultimate Culinary Empire! Pure gold accents & +325% VIP payouts!'
  }
];

// Repeatable Tool & Kitchen Equipment Upgrades (6 Levels each + Unlimited Mastery!)
export const TOOL_UPGRADES = {
  chop: {
    id: 'chop',
    name: 'Chef Knives & Prep Board',
    icon: '🔪',
    baseCost: 70,
    costScale: 1.75,
    maxLevel: 8,
    tiers: ['Rusty Knife', 'Steel Chef Knife', 'Damascus Blade', 'Twin Prep Pro', 'Laser Slicer', 'Sonic Chopper', 'Master Katana', 'Quantum Dicer'],
    desc: 'Speeds up chopping meat, fish, veggies & fruit dramatically.'
  },
  grill: {
    id: 'grill',
    name: 'Stove & Flame Grill',
    icon: '🔥',
    baseCost: 85,
    costScale: 1.75,
    maxLevel: 8,
    tiers: ['Camp Stove', 'Cast Iron Range', 'Twin Gas Burner', 'Infrared Chargrill', 'Turbo Induction', 'Plasma Searer', 'Vulcan Forge', 'Solar Chef Range'],
    desc: 'Cooks steaks, rice, pasta, eggs & soups much faster + adds extra burner!'
  },
  fryer: {
    id: 'fryer',
    name: 'Golden Deep Fryer',
    icon: '🍟',
    baseCost: 80,
    costScale: 1.75,
    maxLevel: 8,
    tiers: ['Mini Oil Pot', 'Diner Basket Fryer', 'Twin Crisp Vat', 'Pressure Fryer', 'Air-Gold Turbo', 'flash-Crisp 5000', 'Royal Gilded Vat', 'Hyper-Crisp Pro'],
    desc: 'Blazingly fast French fries, crispy chicken & battered fish.'
  },
  oven: {
    id: 'oven',
    name: 'Artisan Brick Oven',
    icon: '🍕',
    baseCost: 110,
    costScale: 1.8,
    maxLevel: 8,
    tiers: ['Clay Hearth', 'Stone Pizza Oven', 'Wood-Fire Dome', 'Convection Deck', 'Dual Artisan Kiln', 'Volcanic Hearth', 'Michelin Gold Kiln', 'Starlight Oven'],
    desc: 'Bakes pizzas, croissants, lava cakes & cheesecakes rapidly.'
  },
  drink: {
    id: 'drink',
    name: 'Barista & Smoothie Bar',
    icon: '☕',
    baseCost: 75,
    costScale: 1.7,
    maxLevel: 8,
    tiers: ['Drip Pot', 'Steam Espresso', 'Dual Café Barista', 'Nitro Cold-Brew', 'Vortex Blender Pro', 'Symphony Barista', 'Gold Roast Tower', 'Instant Elixir Bar'],
    desc: 'Brews espressos and blends tropical berry smoothies in a flash.'
  },
  chefSpeed: {
    id: 'chefSpeed',
    name: 'Chef Shoes & Stamina',
    icon: '👟',
    baseCost: 90,
    costScale: 1.7,
    maxLevel: 8,
    tiers: ['Kitchen Clogs', 'Non-Slip Sneakers', 'Lightweight Runners', 'Turbo Chef Boots', 'Hover Soles', 'Lightning Greaves', 'Royal Dash Boots', 'Supersonic Chef'],
    desc: 'Increases your Chef walking & dashing speed across the kitchen.'
  },
  sousChef: {
    id: 'sousChef',
    name: 'AI Sous-Chef Bots',
    icon: '🤖',
    baseCost: 260,
    costScale: 2.1,
    maxLevel: 5,
    tiers: ['No Helper Bot', '1x Sous-Chef Bot', '2x Fast Sous-Bots', '3x Master Bots', '4x Elite Culinary Brigade'],
    desc: 'Hires autonomous 3D Robot Chefs that prepare & deliver customer orders!'
  },
  decorAmbiance: {
    id: 'decorAmbiance',
    name: 'Hotel Decor & Music',
    icon: '🎶',
    baseCost: 120,
    costScale: 1.8,
    maxLevel: 8,
    tiers: ['Plain Hall', 'Potted Plants', 'Jazz Speakers', 'Crystal Lamps', 'Lobby Fountain', 'Golden Statues', 'VIP Red Carpet', 'Royal Symphony'],
    desc: 'Adds 3D decorations to the hotel, boosting guest patience & generosity!'
  }
};
