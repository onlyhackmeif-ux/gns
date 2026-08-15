/**
 * lib/card-registry.ts
 *
 * Mint + ownership tracking for card instances. Deliberately mirrors the
 * pattern in ledger.py (mint / transfer / supply tracking) so the two
 * systems feel consistent, and so this can be swapped for a real
 * ERC-721/1155 contract call later without changing its call sites — see
 * NFT_ROADMAP.md.
 *
 * This is an in-memory reference implementation. A real deployment needs
 * this backed by a persistent database (or, in Phase 2, an actual chain).
 */

import type { CardDefinition, CardInstance, Rarity } from "@/types/cards";
import { RARITY, rollRarity } from "./rarity";

export class CardRegistry {
  private definitions = new Map<string, CardDefinition>();
  private instances = new Map<string, CardInstance>();
  private mintedCountByDesign = new Map<string, number>();
  private mintedCountByRarity = new Map<Rarity, number>();
  private ownerIndex = new Map<string, Set<string>>(); // owner -> tokenIds

  registerDefinition(def: CardDefinition) {
    this.definitions.set(def.designId, def);
  }

  getDefinition(designId: string): CardDefinition | undefined {
    return this.definitions.get(designId);
  }

  allDefinitions(): CardDefinition[] {
    return [...this.definitions.values()];
  }

  /** Mint one new instance of a specific design to an owner. Enforces the
   *  rarity supply cap, if that tier has one. */
  mint(designId: string, owner: string, foil = false): CardInstance {
    const def = this.definitions.get(designId);
    if (!def) throw new Error(`Unknown card design: ${designId}`);

    const cap = RARITY[def.rarity].supplyCap;
    const mintedForRarity = this.mintedCountByRarity.get(def.rarity) ?? 0;
    if (cap !== null && mintedForRarity >= cap) {
      throw new Error(
        `${RARITY[def.rarity].label} supply cap (${cap}) reached — no more can ever be minted.`
      );
    }

    const serial = (this.mintedCountByDesign.get(designId) ?? 0) + 1;
    const tokenId = `${def.setCode}-${designId}-${String(serial).padStart(6, "0")}`;

    const instance: CardInstance = {
      tokenId,
      designId,
      owner,
      serialNumber: serial,
      mintedAt: new Date().toISOString(),
      foil,
    };

    this.instances.set(tokenId, instance);
    this.mintedCountByDesign.set(designId, serial);
    this.mintedCountByRarity.set(def.rarity, mintedForRarity + 1);
    this.indexOwner(owner, tokenId);

    return instance;
  }

  /** Open a "pack": mint N random-rarity cards from all registered
   *  designs to an owner. */
  mintPack(owner: string, size = 5): CardInstance[] {
    const byRarity = new Map<Rarity, CardDefinition[]>();
    for (const def of this.definitions.values()) {
      const list = byRarity.get(def.rarity) ?? [];
      list.push(def);
      byRarity.set(def.rarity, list);
    }

    const pulled: CardInstance[] = [];
    for (let i = 0; i < size; i++) {
      let rarity = rollRarity();
      // fall back to common if nothing registered at the rolled tier, or
      // if that tier's supply cap is already exhausted
      let pool = byRarity.get(rarity) ?? [];
      if (pool.length === 0) {
        rarity = "common";
        pool = byRarity.get(rarity) ?? [];
      }
      if (pool.length === 0) continue; // no cards registered at all
      const def = pool[Math.floor(Math.random() * pool.length)];
      try {
        pulled.push(this.mint(def.designId, owner));
      } catch {
        // hit a supply cap mid-pack — fall back to a common instead
        const commons = byRarity.get("common") ?? [];
        if (commons.length > 0) {
          const fallback = commons[Math.floor(Math.random() * commons.length)];
          pulled.push(this.mint(fallback.designId, owner));
        }
      }
    }
    return pulled;
  }

  transfer(tokenId: string, from: string, to: string) {
    const instance = this.instances.get(tokenId);
    if (!instance) throw new Error(`Unknown card token: ${tokenId}`);
    if (instance.owner !== from) {
      throw new Error(`${from} does not own ${tokenId}.`);
    }
    instance.owner = to;
    this.deindexOwner(from, tokenId);
    this.indexOwner(to, tokenId);
  }

  ownedBy(owner: string): CardInstance[] {
    const ids = this.ownerIndex.get(owner) ?? new Set();
    return [...ids].map((id) => this.instances.get(id)!).filter(Boolean);
  }

  circulatingSupply(designId: string): number {
    return this.mintedCountByDesign.get(designId) ?? 0;
  }

  supplyRemaining(rarity: Rarity): number | null {
    const cap = RARITY[rarity].supplyCap;
    if (cap === null) return null;
    return cap - (this.mintedCountByRarity.get(rarity) ?? 0);
  }

  private indexOwner(owner: string, tokenId: string) {
    const set = this.ownerIndex.get(owner) ?? new Set();
    set.add(tokenId);
    this.ownerIndex.set(owner, set);
  }

  private deindexOwner(owner: string, tokenId: string) {
    this.ownerIndex.get(owner)?.delete(tokenId);
  }
}
