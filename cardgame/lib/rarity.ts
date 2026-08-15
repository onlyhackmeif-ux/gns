/**
 * lib/rarity.ts
 *
 * Rarity tiers, mint weights, and the visual "seal" token system.
 *
 * Design direction: cards read as sealed relic tablets rather than
 * generic holo-foil trading cards — a nod to "Solomon's Seal." Rarity is
 * communicated by a wax-seal badge in the corner, not a star count.
 */

import type { Rarity } from "@/types/cards";

interface RarityConfig {
  label: string;
  /** Relative mint weight — higher pulls more often. Roughly matches the
   *  60/25/10/3.5/1.2/0.3 spread of most physical TCGs. */
  weight: number;
  /** Ink/wax color used for the seal badge and card border glow. */
  seal: string;
  /** Subtle background tint for the card face. */
  tint: string;
  /** Total supply cap across all future mints of any design at this tier.
   *  null = uncapped (commons stay printable). This is what actually
   *  makes "rarer and rarer" true over time instead of just a label. */
  supplyCap: number | null;
}

export const RARITY: Record<Rarity, RarityConfig> = {
  common: {
    label: "Common",
    weight: 600,
    seal: "#6B6B6E",
    tint: "#EDE6D3",
    supplyCap: null,
  },
  uncommon: {
    label: "Uncommon",
    weight: 250,
    seal: "#4C6B5D",
    tint: "#E7E9DC",
    supplyCap: null,
  },
  rare: {
    label: "Rare",
    weight: 100,
    seal: "#3A5A78",
    tint: "#E3E7EC",
    supplyCap: 50_000,
  },
  epic: {
    label: "Epic",
    weight: 35,
    seal: "#6B3A78",
    tint: "#E9E3EC",
    supplyCap: 10_000,
  },
  legendary: {
    label: "Legendary",
    weight: 12,
    seal: "#B08D3D",
    tint: "#F2EAD3",
    supplyCap: 1_000,
  },
  mythic: {
    label: "Mythic",
    weight: 3,
    seal: "#8B2E2E",
    tint: "#F0DFDD",
    supplyCap: 100,
  },
};

const RARITY_ORDER: Rarity[] = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
];

/** Weighted random pull, for pack-opening / mint simulation. */
export function rollRarity(rng: () => number = Math.random): Rarity {
  const total = RARITY_ORDER.reduce((sum, r) => sum + RARITY[r].weight, 0);
  let roll = rng() * total;
  for (const r of RARITY_ORDER) {
    roll -= RARITY[r].weight;
    if (roll <= 0) return r;
  }
  return "common";
}

export function rarityRank(r: Rarity): number {
  return RARITY_ORDER.indexOf(r);
}

export { RARITY_ORDER };
