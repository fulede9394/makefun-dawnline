// The lake's cast of characters: species, baits and the shape of a day.
export const VIEW = { width: 1280, height: 800, waterY: 430, dockX: 238, rodTip: { x: 318, y: 300 } };

export const SPECIES = [
  { id: 'perch',   name: 'Yellow Perch',  color: '#e8b93e', belly: '#f7e3a1', kg: [0.2, 0.9],  pricePerKg: 9,  fight: 0.55, weight: 30 },
  { id: 'trout',   name: 'Rainbow Trout', color: '#7fb069', belly: '#e9f5db', kg: [0.4, 1.8],  pricePerKg: 16, fight: 0.8,  weight: 24 },
  { id: 'bass',    name: 'Largemouth Bass', color: '#4c956c', belly: '#dce8c8', kg: [0.6, 3.2], pricePerKg: 14, fight: 1.0, weight: 18 },
  { id: 'catfish', name: 'Channel Catfish', color: '#5b6b8c', belly: '#c3cbdd', kg: [1.2, 6.5], pricePerKg: 11, fight: 1.25, weight: 10 },
  { id: 'pike',    name: 'Northern Pike', color: '#386641', belly: '#f2e8cf', kg: [1.0, 5.0],  pricePerKg: 19, fight: 1.45, weight: 6 },
  { id: 'koi',     name: 'Golden Koi',    color: '#f4a259', belly: '#ffe8d6', kg: [0.8, 2.4],  pricePerKg: 60, fight: 1.1,  weight: 2 },
];

export const BAITS = [
  { id: 'worm',   name: 'Garden Worm',  cost: 0,  lure: 1.0,  rareBoost: 1 },
  { id: 'shrimp', name: 'River Shrimp', cost: 25, lure: 1.35, rareBoost: 2 },
  { id: 'spoon',  name: 'Copper Spoon', cost: 60, lure: 1.7,  rareBoost: 4 },
];

export const DAY = { startHour: 6, endHour: 18, castMinutes: 24 };
