import React, { useEffect, useMemo, useRef, useState } from 'react';
import { downloadBlob } from '../lib/sanitize';

/**
 * FiveM item icon makers (batch 76): item / weapon / food / drug / tool /
 * vehicle-key icon makers. Presets (71 drawn items with weights, stack
 * flags and descriptions), rarities, frame geometry, sizes and the
 * ox_inventory / QBCore / ESX registration snippets were extracted from
 * the gtatools.net download (static chunk 00064.js) and reimplemented
 * natively in ZeroPDF's theme with our own SVG art. Browser-only.
 */

const labelCls = 'block text-xs font-medium mb-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';
const hintCls = 'text-xs text-neutral-500 mt-1';
const btnCls = 'min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const btnOn = 'border-blue-600 bg-blue-600/10 font-semibold';
const btnOff = 'border-neutral-200 dark:border-neutral-800';

const luaStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/* ---------- art: one stroke path set per preset (24x24 viewBox) ---------- */
const ART: Record<string, string[]> = {
  weapon_pistol: ['M3 8h13l5 2-1 3h-6l-1 7H9l1-7H6L5 10H3z', 'M10 13h4'],
  weapon_carbinerifle: ['M2 10h11l3-3h4l-1 4h-5l1 4h-3l-1-4H8l-1 5H4l1-5H2z', 'M15 7V5h4v2'],
  weapon_pumpshotgun: ['M2 9h14l6 1-1 3H9l-2 6H4l2-6H2z', 'M9 9v4', 'M12 9v4'],
  'ammo-9': ['M7 21V11l2-6 2 6v10z', 'M14 21V11l2-6 2 6v10z', 'M5 21h14'],
  weapon_knife: ['M4 20l7-7', 'M11 13L20 4c1 5-2 10-7 12l-2-3z', 'M8 16l2 2'],
  weapon_bat: ['M5 19L16 4a3 3 0 0 1 4 4L9 21l-4-2z', 'M5 15l4 4'],
  weapon_machete: ['M4 20l6-6', 'M10 14C12 8 16 4 21 3c0 6-3 11-8 13l-3-2z'],
  weapon_hatchet: ['M13 21L7 9', 'M7 9C7 5 10 3 15 3l1 6c-4 1-7 1-9 0z'],
  weapon_grenade: ['M9 8h6v3a6 6 0 1 1-6 0z', 'M12 8V5h5', 'M9 13h6', 'M9 17h6'],
  weapon_stungun: ['M13 2L5 13h5l-1 9 8-11h-5z'],
  armour: ['M12 3l7 3v6c0 5-3 8-7 9-4-1-7-4-7-9V6z', 'M12 8v8', 'M8 11h8'],
  scope: ['M12 3v4', 'M12 17v4', 'M3 12h4', 'M17 12h4', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],
  burger: ['M4 10a8 5 0 0 1 16 0z', 'M3 14h18', 'M4 18a8 4 0 0 0 16 0z', 'M8 8h.01M12 7h.01M16 8h.01'],
  pizza: ['M4 5l16 3-9 13z', 'M4 5c5 2 11 3 16 3', 'M10 11h.01M13 14h.01M9 15h.01'],
  sandwich: ['M3 9l9-5 9 5-9 4z', 'M3 13l9 4 9-4', 'M3 17l9 4 9-4'],
  donut: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', 'M7 7h.01M17 8h.01M8 17h.01M16 16h.01'],
  water: ['M10 3h4v3l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3z', 'M8 14h8'],
  cola: ['M8 4h8l-1 17H9z', 'M7 9h10', 'M15 4l3-2'],
  coffee: ['M5 9h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z', 'M16 11h2a3 3 0 0 1 0 6h-2', 'M8 3v3M12 3v3'],
  beer: ['M6 5h10v15H6z', 'M16 9h3a3 3 0 0 1 0 6h-3', 'M6 5a3 3 0 0 1 6-2 3 3 0 0 1 4 2'],
  cocktail: ['M4 5h16l-8 8z', 'M12 13v7', 'M8 21h8', 'M16 5l3-3'],
  icecream: ['M7 11h10l-5 10z', 'M7 11a5 5 0 1 1 10 0', 'M12 3h.01'],
  chicken: ['M15 4a6 6 0 1 0 4 9l3 3a2 2 0 1 1-3 3l-3-3a6 6 0 0 1-1-12z'],
  fish: ['M3 12c3-4 7-6 11-6 3 0 5 2 7 6-2 4-4 6-7 6-4 0-8-2-11-6z', 'M3 12l-1-5M3 12l-1 5', 'M16 10h.01'],
  popcorn: ['M6 9l2 12h8l2-12z', 'M6 9a3 3 0 0 1 3-5 3 3 0 0 1 6 0 3 3 0 0 1 3 5', 'M10 12v6M14 12v6'],
  apple: ['M12 8c-4-3-9 0-8 6 1 5 5 8 8 6 3 2 7-1 8-6 1-6-4-9-8-6z', 'M12 8c0-3 2-4 4-5'],
  cookie: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', 'M9 9h.01M15 10h.01M10 15h.01M15 15h.01'],
  weed_bag: ['M7 4h10v17H7z', 'M7 8h10', 'M12 18c0-4 1-6 4-8-1 4-2 6-4 8zM12 18c0-4-1-6-4-8 1 4 2 6 4 8z'],
  joint: ['M4 20L17 7l3 3L8 21z', 'M17 7l-1-3 4 1-3 5', 'M7 17l2 2'],
  coke_brick: ['M4 9l8-4 8 4v8l-8 4-8-4z', 'M4 9l8 4 8-4', 'M12 13v8'],
  meth: ['M7 4h10l3 6-8 10L4 10z', 'M4 10h16', 'M12 20L9 10l3-6 3 6z'],
  pills: ['M5 15l8-8a4 4 0 0 1 6 6l-8 8a4 4 0 0 1-6-6z', 'M9 11l4 4'],
  lean: ['M10 3h4v4l3 4v9a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-9l3-4z', 'M7 15h10'],
  adrenaline: ['M14 4l6 6', 'M12 6l6 6-7 7H5v-6z', 'M5 19l-2 2', 'M9 9l6 6'],
  chemicals: ['M10 3h4', 'M11 3v6l-5 10a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-5-10V3', 'M8 16h8'],
  weed_seed: ['M12 21v-8', 'M12 13c0-4-3-7-8-7 0 5 3 8 8 7z', 'M12 11c0-4 3-6 8-6 0 5-3 7-8 6z'],
  lockpick: ['M4 20l9-9', 'M13 11l6-6a3 3 0 0 1 4 4l-3 3', 'M15 9l2 2'],
  repairkit: ['M14 7a4 4 0 0 1 5-4l-3 3 2 2 3-2a4 4 0 0 1-5 5L7 20a2 2 0 0 1-3-3z'],
  drill: ['M3 8h10v6H3z', 'M13 10h4l4 1-4 1h-4', 'M6 14v6h4v-6', 'M6 8V5h6v3'],
  hammer: ['M13 4l7 7', 'M11 6l4-3 5 5-3 4z', 'M11 10L4 21'],
  radio: ['M7 8h10v13H7z', 'M7 8L17 3', 'M10 13h4', 'M10 17h.01M14 17h.01'],
  phone: ['M8 3h8v18H8z', 'M11 18h2'],
  laptop: ['M5 5h14v11H5z', 'M3 20h18l-2-4H5z'],
  flashlight: ['M10 3h4l1 5H9z', 'M9 8h6v13H9z', 'M12 12v3'],
  jerrycan: ['M6 5h9l4 4v11H6z', 'M6 5l4 4', 'M10 12l5 5M15 12l-5 5'],
  bandage: ['M4 15l8-8a4 4 0 0 1 6 6l-8 8a4 4 0 0 1-6-6z', 'M10 10h4M12 8v4'],
  firstaid: ['M4 8h16v12H4z', 'M9 8V5h6v3', 'M12 11v6M9 14h6'],
  id_card: ['M3 6h18v13H3z', 'M7 11a2 2 0 1 0 0 .01', 'M5 17c1-2 3-2 4 0', 'M14 10h5M14 14h5'],
  cash: ['M3 7h18v10H3z', 'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', 'M6 10h.01M18 14h.01'],
  toolbox: ['M3 10h18v10H3z', 'M9 10V6h6v4', 'M3 14h18', 'M10 14v3h4v-3'],
  scissors: ['M6 6a3 3 0 1 0 0 .01', 'M6 18a3 3 0 1 0 0 .01', 'M8 8l12 10', 'M8 16L20 6'],
  pickaxe: ['M5 21L14 10', 'M4 9c5-5 11-6 17-4-2 3-5 4-8 4', 'M14 10l-2-2'],
  vehiclekeys: ['M8 8a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', 'M12 12l9-9', 'M17 7l3 3M14 10l2 2'],
  keys: ['M8 15a5 5 0 1 0 5-5', 'M12 11l9-9', 'M17 6l3 3'],
  car_keys: ['M4 16l2-6h12l2 6', 'M3 16h18v4H3z', 'M7 20v2M17 20v2', 'M7 13h.01M17 13h.01'],
  bike_keys: ['M6 17a4 4 0 1 0 0 .01', 'M18 17a4 4 0 1 0 0 .01', 'M6 17l4-8h5l3 8', 'M10 9H7'],
  truck_keys: ['M3 7h11v10H3z', 'M14 11h4l3 3v3h-7', 'M7 20a2 2 0 1 0 0 .01', 'M17 20a2 2 0 1 0 0 .01'],
  boat_keys: ['M4 15h16l-2 5H7z', 'M12 15V4l6 8z', 'M12 8L7 13'],
  plane_keys: ['M3 12l18-7-5 7 5 7z', 'M9 12l4 7'],
  crate: ['M4 5h16v15H4z', 'M4 5l16 15M20 5L4 20'],
  briefcase: ['M3 8h18v12H3z', 'M9 8V5h6v3', 'M3 13h18', 'M10 13v3h4v-3'],
  backpack: ['M7 8a5 5 0 0 1 10 0v13H7z', 'M9 8V5h6v3', 'M9 14h6v5H9z'],
  gift: ['M4 11h16v10H4z', 'M12 11v10', 'M12 11a3 3 0 1 1 3-3c0 2-3 3-3 3zM12 11a3 3 0 1 0-3-3c0 2 3 3 3 3z'],
  trophy: ['M8 4h8v6a4 4 0 0 1-8 0z', 'M8 6H4a4 4 0 0 0 4 4M16 6h4a4 4 0 0 1-4 4', 'M12 14v4', 'M8 21h8M10 18h4v3h-4z'],
  medal: ['M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', 'M9 13l-2 8 5-3 5 3-2-8', 'M12 6l1 2 2 .3-1.5 1.4.4 2.3L12 11l-1.9 1 .4-2.3L9 8.3 11 8z'],
  dice: ['M5 5h14v14H5z', 'M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01'],
  camera: ['M4 8h16v12H4z', 'M9 8l2-3h2l2 3', 'M12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z'],
  watch: ['M10 3h4l1 5H9z', 'M9 16h6l-1 5h-4z', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 10v2l2 1'],
  diamond: ['M7 4h10l4 6-9 10L3 10z', 'M3 10h18', 'M12 20L9 10l3-6 3 6z'],
  cone: ['M9 21l3-16 3 16z', 'M10 14h4', 'M5 21h14'],
  lamp: ['M9 3h6l3 8H6z', 'M12 11v7', 'M8 21h8M12 18v3'],
};

interface Preset { id: string; label: string; weight: number; stack: boolean; description: string }
const P = (id: string, label: string, weight: number, stack: boolean, description: string): Preset =>
  ({ id, label, weight, stack, description });

const CATS: Record<string, Preset[]> = {
  weapon: [
    P('weapon_pistol', 'Pistol', 1100, false, 'A compact 9mm sidearm.'),
    P('weapon_carbinerifle', 'Carbine Rifle', 3400, false, 'Military-grade assault rifle.'),
    P('weapon_pumpshotgun', 'Pump Shotgun', 3200, false, 'Close-range stopping power.'),
    P('ammo-9', '9mm Ammo', 7, true, 'Pistol rounds.'),
    P('weapon_knife', 'Knife', 300, false, 'Standard combat knife.'),
    P('weapon_bat', 'Baseball Bat', 900, false, 'Aluminium bat.'),
    P('weapon_machete', 'Machete', 1000, false, 'Long blade for the swamps of Grassrivers.'),
    P('weapon_hatchet', 'Hatchet', 900, false, 'Small axe.'),
    P('weapon_grenade', 'Grenade', 400, true, 'Pull the pin, count to three.'),
    P('weapon_stungun', 'Taser', 500, false, 'Non-lethal stun gun.'),
    P('armour', 'Body Armour', 3000, true, 'Kevlar vest.'),
    P('scope', 'Scope', 200, true, 'Weapon optic attachment.'),
  ],
  food: [
    P('burger', 'Burger', 220, true, 'A Burger Shot classic.'),
    P('pizza', 'Pizza Slice', 150, true, 'Hot slice from Vice Beach.'),
    P('sandwich', 'Sandwich', 200, true, 'Fresh from the deli.'),
    P('donut', 'Donut', 80, true, 'Fresh from the station.'),
    P('water', 'Water', 500, true, 'Stay hydrated.'),
    P('cola', 'eCola', 330, true, 'Ice-cold soda.'),
    P('coffee', 'Coffee', 250, true, 'Bean Machine, extra shot.'),
    P('beer', 'Beer', 500, true, 'Pißwasser, of course.'),
    P('cocktail', 'Cocktail', 300, true, 'Ocean Drive happy hour.'),
    P('icecream', 'Ice Cream', 150, true, 'Melts fast in Leonida.'),
    P('chicken', 'Fried Chicken', 200, true, "Cluckin' Bell bucket."),
    P('fish', 'Fish', 600, true, 'Caught off the Keys.'),
    P('popcorn', 'Popcorn', 100, true, 'Movie night.'),
    P('apple', 'Apple', 150, true, 'One a day.'),
    P('cookie', 'Cookie', 50, true, 'Fresh baked.'),
  ],
  drug: [
    P('weed_bag', 'Weed Bag', 10, true, 'A small bag of weed.'),
    P('joint', 'Joint', 5, true, 'Rolled and ready.'),
    P('coke_brick', 'Coke Brick', 1000, true, 'Wrapped and taped.'),
    P('meth', 'Meth', 20, true, 'Blue crystal.'),
    P('pills', 'Pills', 10, true, 'Unmarked pills.'),
    P('lean', 'Lean', 300, true, 'Purple drank.'),
    P('adrenaline', 'Adrenaline Shot', 50, true, 'Gets you back on your feet.'),
    P('chemicals', 'Chemicals', 200, true, 'Handle with care.'),
    P('weed_seed', 'Weed Seed', 1, true, 'Plant it somewhere quiet.'),
  ],
  tool: [
    P('lockpick', 'Lockpick', 160, true, 'Very useful if you lose your keys a lot.'),
    P('repairkit', 'Repair Kit', 2500, true, 'Fixes most engine trouble.'),
    P('drill', 'Drill', 2000, false, 'For vaults and safes.'),
    P('hammer', 'Hammer', 800, false, 'Nails, or worse.'),
    P('radio', 'Radio', 500, false, 'Talk on your crew frequency.'),
    P('phone', 'Phone', 200, false, 'Your iFruit.'),
    P('laptop', 'Laptop', 2000, false, 'For hacking the lights.'),
    P('flashlight', 'Flashlight', 300, false, 'Lights the way.'),
    P('jerrycan', 'Jerry Can', 2000, false, 'Twenty litres of fuel.'),
    P('bandage', 'Bandage', 50, true, 'Stops the bleeding.'),
    P('firstaid', 'First Aid Kit', 1200, true, 'Patches you up properly.'),
    P('id_card', 'ID Card', 10, false, 'State of Leonida ID.'),
    P('cash', 'Cash', 0, true, "Clean or dirty, nobody can tell."),
    P('toolbox', 'Toolbox', 3000, false, 'Everything a mechanic needs.'),
    P('scissors', 'Scissors', 100, true, 'Cuts zip ties.'),
    P('pickaxe', 'Pickaxe', 2500, false, 'For the quarry.'),
  ],
  'vehicle-key': [
    P('vehiclekeys', 'Car Keys', 50, false, 'Remote key fob.'),
    P('keys', 'Keys', 30, false, 'A plain key.'),
    P('car_keys', 'Vehicle Key', 50, false, 'Keys to your ride.'),
    P('bike_keys', 'Bike Key', 30, false, 'Keys to the bike.'),
    P('truck_keys', 'Truck Key', 50, false, 'Keys to the rig.'),
    P('boat_keys', 'Boat Key', 50, false, 'Keys to the boat.'),
    P('plane_keys', 'Plane Key', 50, false, 'Keys to the plane.'),
  ],
  prop: [
    P('crate', 'Crate', 5000, false, 'Heavy, and sealed.'),
    P('briefcase', 'Briefcase', 1500, false, "Don't ask what's inside."),
    P('backpack', 'Backpack', 800, false, 'Extra space.'),
    P('gift', 'Gift Box', 500, true, 'Wrapped with a bow.'),
    P('trophy', 'Trophy', 1500, false, 'First place.'),
    P('medal', 'Medal', 100, true, 'Earned it.'),
    P('dice', 'Dice', 20, true, 'Roll for it.'),
    P('camera', 'Camera', 900, false, 'Snap the evidence.'),
    P('watch', 'Gold Watch', 150, true, 'Expensive taste.'),
    P('diamond', 'Diamond', 5, true, 'Flawless cut.'),
    P('cone', 'Traffic Cone', 1500, false, 'Road works.'),
    P('lamp', 'Lamp', 1200, false, 'Furniture prop.'),
  ],
};
const ALL = Object.values(CATS).flat();
const CAT_LIST: Array<[string, string, string]> = [
  ['weapon', 'Weapon', 'Guns, melee, heavy'],
  ['food', 'Food', 'Burger, pizza, drinks'],
  ['drug', 'Drug', 'Contraband items'],
  ['tool', 'Tool', 'Wrench, lockpick, ropes'],
  ['vehicle-key', 'Vehicle Key', 'Car/bike keys'],
  ['prop', 'Prop', 'Generic item crate'],
  ['generic', 'Generic', 'Any custom item'],
];
const RARITIES: Array<[string, string, string]> = [
  ['common', 'Common', '#c3ccd6'],
  ['uncommon', 'Uncommon', '#4ade80'],
  ['rare', 'Rare', '#4a9dff'],
  ['epic', 'Epic', '#b26bff'],
  ['legendary', 'Legendary', '#ffb340'],
];
const FRAMES: Array<[string, string, string]> = [
  ['clean', 'Clean', 'Just the item on a transparent background: what ox_inventory and qb-inventory slots expect'],
  ['glow', 'Rarity glow', 'Transparent, with a soft glow in the rarity colour'],
  ['tile', 'Rarity tile', 'A rounded tile in the rarity colour'],
  ['card', 'Card', 'Tile with the item name under the art'],
];
const AMMO_OX: Record<string, string> = { weapon_pistol: 'ammo-9', weapon_carbinerifle: 'ammo-rifle', weapon_pumpshotgun: 'ammo-shotgun' };
const AMMO_QB: Record<string, string> = { weapon_pistol: 'AMMO_PISTOL', weapon_carbinerifle: 'AMMO_RIFLE', weapon_pumpshotgun: 'AMMO_SHOTGUN' };
const SLOT_EXAMPLES = ['burger', 'lockpick', 'ammo-9', 'water', 'phone'];

function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgba(hex: string, a: number): string {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function shade(hex: string, amt: number): string {
  const [r, g, b] = hexRgb(hex).map((v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))));
  return `rgb(${r},${g},${b})`;
}
function artSvg(id: string, stroke: string, width: number, fill: string): string {
  const paths = (ART[id] ?? ART.crate).map((d) => `<path d="${d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="512" height="512" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}
function drawIcon(art: CanvasImageSource & { width: number; height: number }, size: number, rarityColor: string, frame: string, label: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const l = c.getContext('2d')!;
  const t = size;
  const tile = frame === 'tile' || frame === 'card';
  if (tile) {
    const e = 0.03 * t;
    l.save();
    l.beginPath(); l.roundRect(e, e, t - 2 * e, t - 2 * e, 0.16 * t);
    const rg = l.createRadialGradient(t / 2, 0.38 * t, 0, t / 2, t / 2, 0.75 * t);
    rg.addColorStop(0, shade(rarityColor, -0.55));
    rg.addColorStop(1, shade(rarityColor, -0.86));
    l.fillStyle = rg; l.fill(); l.clip();
    const gloss = l.createLinearGradient(0, e, 0, 0.5 * t);
    gloss.addColorStop(0, 'rgba(255,255,255,0.12)');
    gloss.addColorStop(1, 'rgba(255,255,255,0)');
    l.fillStyle = gloss; l.fillRect(0, 0, t, 0.5 * t);
    l.fillStyle = rarityColor; l.fillRect(0, t - e - 0.035 * t, t, 0.035 * t);
    l.restore();
    l.save();
    l.beginPath(); l.roundRect(e, e, t - 2 * e, t - 2 * e, 0.16 * t);
    l.lineWidth = Math.max(1.5, 0.022 * t);
    const bg = l.createLinearGradient(0, 0, 0, t);
    bg.addColorStop(0, shade(rarityColor, 0.35));
    bg.addColorStop(1, shade(rarityColor, -0.25));
    l.strokeStyle = bg; l.stroke();
    l.restore();
  }
  if (frame === 'glow' || tile) {
    const g = l.createRadialGradient(t / 2, t * (frame === 'card' ? 0.42 : 0.5), 0, t / 2, t / 2, 0.48 * t);
    g.addColorStop(0, rgba(rarityColor, tile ? 0.42 : 0.55));
    g.addColorStop(1, rgba(rarityColor, 0));
    l.fillStyle = g; l.fillRect(0, 0, t, t);
  }
  const s = frame === 'clean' ? 0.07 : frame === 'glow' ? 0.13 : 0.17;
  const box = frame === 'card'
    ? { x: 0.2 * t, y: 0.11 * t, w: 0.6 * t, h: 0.58 * t }
    : { x: t * s, y: t * s, w: t * (1 - 2 * s), h: t * (1 - 2 * s) };
  const scale = Math.min(box.w / art.width, box.h / art.height);
  const w = art.width * scale;
  const h = art.height * scale;
  l.save();
  l.shadowColor = tile || frame === 'glow' ? rgba(rarityColor, 0.9) : 'rgba(0,0,0,0.55)';
  l.shadowBlur = 0.035 * t;
  l.shadowOffsetY = 0.012 * t;
  l.drawImage(art, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
  l.restore();
  if (frame === 'card' && label.trim()) {
    const text = label.trim().toUpperCase();
    let fs = 0.12 * t;
    const setFont = () => { l.font = `700 ${fs}px "Arial Narrow", Impact, sans-serif`; };
    setFont();
    while (l.measureText(text).width * 0.82 > 0.8 * t && fs >= 6) { fs *= 0.92; setFont(); }
    l.save();
    l.translate(t / 2, 0.83 * t);
    l.scale(0.82, 1);
    l.textAlign = 'center'; l.textBaseline = 'middle'; l.lineJoin = 'round';
    l.lineWidth = 0.2 * fs;
    l.strokeStyle = 'rgba(0,0,0,0.85)';
    l.strokeText(text, 0, 0);
    l.fillStyle = '#ffffff';
    l.fillText(text, 0, 0);
    l.restore();
  }
  return c;
}
function snippet(fw: string, name: string, label: string, preset: Preset | null): string {
  const weight = preset?.weight ?? 100;
  const stack = preset?.stack ?? true;
  const desc = preset?.description || `${label}.`;
  const weapon = name.startsWith('weapon_');
  const file = `${fw === 'ox' && weapon ? name.toUpperCase() : name}.png`;
  if (fw === 'ox') {
    if (weapon) {
      return [
        '-- ox_inventory/data/weapons.lua (inside Weapons = { ... })',
        `-- image: ox_inventory/web/images/${file}`,
        `[${luaStr(name.toUpperCase())}] = {`,
        `\tlabel = ${luaStr(label)},`,
        `\tweight = ${weight},`,
        '\tdurability = 0.1,',
        ...(AMMO_OX[name] ? [`\tammoname = ${luaStr(AMMO_OX[name])},`] : []),
        '},',
      ].join('\n');
    }
    return `-- ox_inventory/data/items.lua\n-- image: ox_inventory/web/images/${file}\n[${luaStr(name)}] = {\n\tlabel = ${luaStr(label)},\n\tweight = ${weight},\n\tstack = ${stack},\n\tclose = true,\n\tdescription = ${luaStr(desc)},\n},`;
  }
  if (fw === 'qb') {
    const parts = [
      `name = ${luaStr(name)}`, `label = ${luaStr(label)}`, `weight = ${weight}`,
      `type = ${luaStr(weapon ? 'weapon' : 'item')}`,
      ...(weapon && AMMO_QB[name] ? [`ammotype = ${luaStr(AMMO_QB[name])}`] : []),
      `image = ${luaStr(file)}`, `unique = ${weapon || !stack}`, `useable = ${!weapon}`,
      'shouldClose = true', `description = ${luaStr(desc)}`,
    ];
    return `-- qb-core/shared/items.lua\n-- image: qb-inventory/html/images/${file}\n${name} = { ${parts.join(', ')} },`;
  }
  const kg = Math.max(1, Math.round(weight / 1000));
  return `-- ESX: run once on your database\n-- image: your inventory's item image folder, e.g. ox_inventory/web/images/${file}\nINSERT INTO \`items\` (\`name\`, \`label\`, \`weight\`, \`rare\`, \`can_remove\`)\nVALUES ('${name.replace(/'/g, "''")}', '${label.replace(/'/g, "''")}', ${kg}, 0, 1);`;
}

function IconTool({ defaultCategory, lockCategory }: { defaultCategory: string; lockCategory: boolean }) {
  const first = (defaultCategory === 'generic' ? CATS.tool : CATS[defaultCategory])[0];
  const [category, setCategory] = useState(defaultCategory);
  const [presetId, setPresetId] = useState(first.id);
  const [label, setLabel] = useState(first.label);
  const [nameOverride, setNameOverride] = useState<string | null>(null);
  const [rarity, setRarity] = useState('common');
  const [frame, setFrame] = useState('clean');
  const [lineWeight, setLineWeight] = useState(1.9);
  const [lines, setLines] = useState('white');
  const [fill, setFill] = useState('tint');
  const [upload, setUpload] = useState<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState(256);
  const [format, setFormat] = useState('png');
  const [fw, setFw] = useState('ox');
  const [tab, setTab] = useState('item');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [slotUrl, setSlotUrl] = useState('');
  const [artImg, setArtImg] = useState<HTMLImageElement | null>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);

  const items = category === 'generic' ? ALL : CATS[category];
  const preset = items.find((i) => i.id === presetId) ?? null;
  const name = nameOverride ?? (preset && preset.label === label
    ? preset.id
    : label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'item');
  const rarityColor = RARITIES.find((r) => r[0] === rarity)?.[2] ?? '#c3ccd6';
  const fileBase = fw === 'ox' && name.startsWith('weapon_') ? name.toUpperCase() : name;
  const code = useMemo(
    () => snippet(fw, name, label.trim() || 'Item', preset && preset.label === label.trim() ? preset : null),
    [fw, name, label, preset],
  );
  const slotExamples = SLOT_EXAMPLES.filter((id) => id !== presetId).slice(0, 4);

  const pick = (p: Preset) => { setPresetId(p.id); setLabel(p.label); setNameOverride(null); setUpload(null); };

  useEffect(() => {
    const stroke = lines === 'white' ? '#ffffff' : rarityColor;
    const svg = artSvg(presetId, stroke, lineWeight, fill === 'tint' ? rgba(rarityColor, 0.32) : 'none');
    const img = new Image();
    let live = true;
    img.onload = () => { if (live) setArtImg(img); };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    return () => { live = false; };
  }, [presetId, lineWeight, lines, fill, rarityColor]);

  useEffect(() => {
    const art = upload ?? artImg;
    const canvas = previewRef.current;
    if (!art || !canvas) return;
    const drawn = drawIcon(art as CanvasImageSource & { width: number; height: number }, 640, rarityColor, frame, label);
    canvas.width = 640; canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (ctx) { ctx.clearRect(0, 0, 640, 640); ctx.drawImage(drawn, 0, 0); }
    setSlotUrl(canvas.toDataURL('image/png'));
  }, [upload, artImg, rarityColor, frame, label]);

  const onUpload = (file: File) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { setError('Use a PNG, JPG or WebP image.'); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      let minX = c.width; let minY = c.height; let maxX = -1; let maxY = -1;
      for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < c.width; x++) {
          if (data[(y * c.width + x) * 4 + 3] > 8) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < 0) { setUpload(c); setError(''); return; }
      const out = document.createElement('canvas');
      out.width = maxX - minX + 1; out.height = maxY - minY + 1;
      out.getContext('2d')!.drawImage(c, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
      setUpload(out);
      setError('');
    };
    img.onerror = () => { URL.revokeObjectURL(url); setError('Use a PNG, JPG or WebP image.'); };
    img.src = url;
  };

  const render = () => {
    const art = upload ?? artImg;
    if (!art) return null;
    return drawIcon(art as CanvasImageSource & { width: number; height: number }, size, rarityColor, frame, label);
  };
  const download = () => {
    const canvas = render();
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) { setError('Your browser could not create that file. Try PNG.'); return; }
      downloadBlob(blob, `${fileBase}.${format}`);
      setStatus(`Saved ${fileBase}.${format} · ${size} × ${size}`);
      window.setTimeout(() => setStatus(''), 2400);
    }, `image/${format}`);
  };
  const copyPng = async () => {
    const canvas = render();
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (!blob) throw new Error('no blob');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setStatus('Copied as PNG');
    } catch {
      setError('Your browser blocked copying images. Use Download instead.');
    }
    window.setTimeout(() => setStatus(''), 2400);
  };
  const reroll = () => {
    const pool = items.filter((i) => i.id !== presetId);
    pick(pool[Math.floor(Math.random() * pool.length)]);
    setRarity(RARITIES[Math.floor(Math.random() * RARITIES.length)][0]);
  };

  const seg = (labelText: string, value: string, onChange: (v: string) => void, options: Array<[string, string]>) => (
    <div>
      <span className={labelCls}>{labelText}</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label={labelText}>
        {options.map(([id, text]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
            className={`${btnCls} ${value === id ? btnOn : btnOff}`}>{text}</button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <section className={cardCls}>
        <label htmlFor="ic-label" className={labelCls}>Item label</label>
        <div className="flex flex-wrap items-center gap-2">
          <input id="ic-label" value={label} maxLength={24} placeholder="e.g. AK-47"
            onChange={(e) => setLabel(e.currentTarget.value)} className="input-field min-w-[200px] flex-1" />
          <button type="button" className="btn-primary min-h-[44px] text-xs" onClick={download}>
            Download {format.toUpperCase()}
          </button>
        </div>
        <p className={hintCls}>Saves as <span className="font-mono">{fileBase}.{format}</span> · {size} × {size} px, transparent background.</p>
        {error && <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
        {status && <p role="status" className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">{status}</p>}
      </section>

      <div className="grid gap-4 lg:grid-cols-2 items-start">
        <section className={cardCls} aria-label="Live preview">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Live preview</h2>
            <span className="flex gap-2">
              <button type="button" className={`${btnCls} ${btnOff}`} onClick={reroll}>Reroll</button>
              <button type="button" className={`${btnCls} ${btnOff}`} onClick={copyPng}>Copy PNG</button>
            </span>
          </div>
          <div className="flex justify-center rounded-xl p-4"
            style={{ backgroundImage: 'repeating-conic-gradient(#3f3f46 0% 25%, #27272a 0% 50%)', backgroundSize: '24px 24px' }}>
            <canvas ref={previewRef} width={640} height={640} aria-label={`${label} icon preview`}
              className="block h-auto w-full max-w-[300px]" />
          </div>
          <p className="mb-2 mt-4 text-center text-xs font-medium">In an inventory slot</p>
          <div className="mx-auto grid max-w-[340px] grid-cols-5 gap-1.5">
            <div className="relative flex aspect-square items-center justify-center rounded-md border bg-neutral-900"
              style={{ borderColor: rgba(rarityColor, 0.8) }}>
              {slotUrl && <img src={slotUrl} alt="" className="h-[78%] w-[78%] object-contain" />}
              <span className="absolute right-1 top-0.5 font-mono text-xs text-neutral-400">1x</span>
            </div>
            {slotExamples.map((id, i) => (
              <div key={id} className="relative flex aspect-square items-center justify-center rounded-md border border-neutral-700 bg-neutral-900">
                <svg viewBox="0 0 24 24" width={28} height={28} fill="none" stroke="#e5e5e5" strokeWidth={1.9}
                  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {(ART[id] ?? []).map((d) => <path key={d} d={d} />)}
                </svg>
                <span className="absolute right-1 top-0.5 font-mono text-xs text-neutral-400">{i + 2}x</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm font-semibold">{label} · {RARITIES.find((r) => r[0] === rarity)?.[1]}</p>
          <p className={hintCls}>Drop it into ox_inventory/web/images or qb-inventory/html/images — the file is named after the item so it loads without extra config.</p>
        </section>

        <section className={cardCls}>
          <div className="mb-4 grid grid-cols-3 gap-2" role="tablist" aria-label="Settings">
            {[['item', 'Item'], ['style', 'Style'], ['export', 'Export']].map(([id, text]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                className={`${btnCls} ${tab === id ? btnOn : btnOff}`}>{text}</button>
            ))}
          </div>

          {tab === 'item' && (
            <div className="space-y-4">
              {!lockCategory && (
                <div>
                  {seg('Category', category, (v) => {
                    setCategory(v);
                    if (v !== 'generic') pick(CATS[v][0]);
                  }, CAT_LIST.map(([id, text]) => [id, text]))}
                  <p className={hintCls}>{CAT_LIST.find((c) => c[0] === category)?.[2]} · {items.length} items</p>
                </div>
              )}
              <div>
                <span className={labelCls}>Item art ({items.length})</span>
                <div className="grid max-h-[340px] grid-cols-4 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-6" role="group" aria-label="Item art">
                  {items.map((p) => {
                    const on = !upload && p.id === presetId;
                    return (
                      <button key={p.id} type="button" aria-pressed={on} title={`${p.label} (${p.id})`} onClick={() => pick(p)}
                        className={`flex min-h-[44px] flex-col items-center gap-1 rounded-lg border px-1 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${on ? btnOn : btnOff}`}>
                        <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" strokeWidth={1.9}
                          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          {(ART[p.id] ?? []).map((d) => <path key={d} d={d} />)}
                        </svg>
                        <span className="line-clamp-1 text-center text-xs leading-tight">{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <span className={labelCls}>Custom artwork (optional)</span>
                <div className="flex flex-wrap gap-2">
                  <label className={`${btnCls} ${btnOff} inline-flex cursor-pointer items-center`}>
                    {upload ? 'Replace artwork' : 'Upload your own art'}
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only"
                      onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) onUpload(f); e.currentTarget.value = ''; }} />
                  </label>
                  {upload && (
                    <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => setUpload(null)}>Clear artwork</button>
                  )}
                </div>
                <p className={hintCls}>PNG/JPG/WebP — replaces the item art. Empty edges are trimmed so every icon sits centred at the same size.</p>
              </div>
              <div>
                <label htmlFor="ic-name" className={labelCls}>Item name (spawn code)</label>
                <input id="ic-name" value={name} maxLength={40} spellCheck={false}
                  onChange={(e) => setNameOverride(e.currentTarget.value.toLowerCase().replace(/[^a-z0-9_-]/g, '_'))}
                  className="input-field font-mono text-xs" />
                <p className={hintCls}>Lowercase, no spaces. The file and the code below use it.</p>
              </div>
            </div>
          )}

          {tab === 'style' && (
            <div className="space-y-4">
              <div>
                <span className={labelCls}>Rarity</span>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Rarity">
                  {RARITIES.map(([id, text, color]) => (
                    <button key={id} type="button" aria-pressed={rarity === id} onClick={() => setRarity(id)}
                      className={`${btnCls} ${rarity === id ? btnOn : btnOff}`}>
                      <span aria-hidden="true" className="mr-1.5 inline-block h-3 w-3 rounded-full align-[-2px]" style={{ background: color }} />
                      {text}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                {seg('Background', frame, setFrame, FRAMES.map(([id, text]) => [id, text]))}
                <p className={hintCls}>{FRAMES.find((f) => f[0] === frame)?.[2]}</p>
              </div>
              {!upload && (
                <>
                  <div>
                    <label htmlFor="ic-line" className={labelCls}>Line weight: {lineWeight.toFixed(2)}</label>
                    <input id="ic-line" type="range" min={1.2} max={2.8} step={0.05} value={lineWeight}
                      onChange={(e) => setLineWeight(Number(e.currentTarget.value))} className="w-full" />
                  </div>
                  {seg('Lines', lines, setLines, [['white', 'White'], ['rarity', 'Rarity colour']])}
                  {seg('Fill', fill, setFill, [['tint', 'Tinted'], ['none', 'None']])}
                </>
              )}
            </div>
          )}

          {tab === 'export' && (
            <div className="space-y-4">
              <div>
                {seg('Size', String(size), (v) => setSize(Number(v)),
                  [100, 128, 256, 512].map((n) => [String(n), `${n} × ${n}`]))}
                <p className={hintCls}>Most inventory packs use 100 × 100; 256 or 512 stay sharp on 1440p and 4K screens.</p>
              </div>
              {seg('File type', format, setFormat, [['png', 'PNG'], ['webp', 'WebP']])}
              <div>
                {seg('Register the item', fw, setFw, [['ox', 'ox_inventory'], ['qb', 'QBCore'], ['esx', 'ESX']])}
                <div className="mt-2 overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-3 py-2 dark:border-neutral-800">
                    <span className="truncate font-mono text-xs">{fw === 'esx' ? `${name}.sql` : `${name}.lua`}</span>
                    <button type="button" className="btn-primary min-h-[44px] text-xs"
                      onClick={async () => {
                        try { await navigator.clipboard.writeText(code); setStatus('Code copied'); }
                        catch { setError('Copy failed — clipboard unavailable'); }
                        window.setTimeout(() => setStatus(''), 2400);
                      }}>Copy</button>
                  </div>
                  <pre className="max-h-[260px] overflow-auto whitespace-pre-wrap break-words p-3 font-mono text-xs leading-relaxed">{code}</pre>
                </div>
                <p className={hintCls}>Edit the weight and description to suit your server before you add it.</p>
              </div>
              <button type="button" className="btn-primary min-h-[44px] w-full text-xs" onClick={download}>
                Download {fileBase}.{format} ({size} × {size})
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function FivemIconTools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'fivem-item-icon-maker': return <IconTool defaultCategory="generic" lockCategory={false} />;
    case 'fivem-weapon-icon-maker': return <IconTool defaultCategory="weapon" lockCategory />;
    case 'fivem-food-icon-maker': return <IconTool defaultCategory="food" lockCategory />;
    case 'fivem-drug-icon-maker': return <IconTool defaultCategory="drug" lockCategory />;
    case 'fivem-tool-icon-maker': return <IconTool defaultCategory="tool" lockCategory />;
    case 'fivem-vehicle-key-icon-maker': return <IconTool defaultCategory="vehicle-key" lockCategory />;
    default: return null;
  }
}
