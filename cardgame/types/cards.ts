/**
 * types/cards.ts
 *
 * Core data model for the trading card game. Ownership is modeled the same
 * way a real NFT would be (unique tokenId, owner address, immutable
 * metadata hash) so this can later be backed by an actual on-chain
 * contract without changing anything that reads from it — see
 * NFT_ROADMAP.md for what that migration actually involves.
 */

export type Rarity =
  | "common"
  | "uncommon"
  | "rare"
  | "epic"
  | "legendary"
  | "mythic";

export type CardType = "creature" | "spell" | "artifact" | "seal";

/** Keyword abilities available to creature cards. Add new ones here. */
export type Keyword =
  | "guard" // must be attacked before other creatures
  | "swift" // can attack the turn it's summoned
  | "drain" // damage dealt heals the controller
  | "ward" // ignores the first instance of damage each turn
  | "echo"; // triggers its effect again at end of turn

export interface CardStats {
  cost: number; // energy cost to play
  attack?: number; // creature only
  health?: number; // creature only
}

export interface CardDefinition {
  /** Stable id for the *design* of the card — every copy shares this. */
  designId: string;
  name: string;
  type: CardType;
  rarity: Rarity;
  stats: CardStats;
  keywords: Keyword[];
  text: string; // rules text shown on the card
  flavor?: string;
  setCode: string; // e.g. "SEAL-01" — first set
}

/**
 * A minted, owned instance of a CardDefinition. This is the "NFT" layer —
 * one CardInstance per physical/digital copy, permanently tied to one
 * design. `tokenId` and `owner` are the two fields a real ERC-721/1155
 * contract would also expose, so this struct maps 1:1 onto that later.
 */
export interface CardInstance {
  tokenId: string; // globally unique, e.g. "SEAL-01-000482"
  designId: string; // refers back to CardDefinition.designId
  owner: string; // wallet address or, pre-chain, an account id
  serialNumber: number; // 1-of-N within this design's mint
  mintedAt: string; // ISO timestamp
  /** Foil/holo cosmetic variant — independent of gameplay rarity. */
  foil?: boolean;
}

export interface Deck {
  id: string;
  owner: string;
  name: string;
  /** tokenIds of the 30-40 cards in this deck, not designIds — you play
   *  the specific card you own, same as any real TCG. */
  cardTokenIds: string[];
}
