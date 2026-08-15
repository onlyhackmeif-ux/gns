# Card Game — NFT Roadmap (Phase 2, not yet built)

Phase 1 (this drop) is fully playable and uses the same ownership shape a
real NFT contract would (`tokenId`, `owner`, immutable metadata) — see
`types/cards.ts` and `lib/card-registry.ts`. That's deliberate: moving to
a real chain later means swapping `CardRegistry`'s storage layer, not
redesigning the game, UI, or combat engine.

Here's what "real NFTs on an actual chain" concretely requires, so it's
scoped honestly instead of hand-waved:

## 1. Chain & standard decision
- Which chain: an L2 (Base, Polygon, Arbitrum) for low mint/trade fees,
  vs. Solana, vs. something else. This affects wallet UX, gas costs for
  players, and your marketplace options.
- Contract standard: ERC-721 (each card 1-of-1) vs. ERC-1155 (semi-fungible
  — better fit here, since many players will own the *same* card design at
  different serial numbers/rarities).

## 2. Smart contract development + audit
- Minting logic (packs, rarity weighting, supply caps per rarity — the
  caps in `lib/rarity.ts` need to become on-chain enforced, not
  application-enforced, or they're not real caps).
- Trading/marketplace logic, or integrate with an existing marketplace
  standard instead of building your own.
- **This needs a real security audit before any real value touches it** —
  same category of review flagged in `AUDIT_NOTES.md` for the core token,
  and for the same reason: reentrancy, integer overflow, and minting
  exploits are exactly what happens to unaudited NFT contracts at launch.

## 3. Wallet integration
- MetaMask / WalletConnect (or chain-appropriate equivalent) on the
  frontend.
- Custody question: do players hold their own keys (self-custody,
  standard for NFTs, but you lose the ability to help someone who loses
  access), or does the platform custody on their behalf (much bigger
  compliance surface, closer to money transmission).

## 4. Legal review — before this phase starts, not after
Bring this to the same attorney reviewing Coin A, as one conversation, not
two:
- Tradable, rarity-capped collectibles with real secondary-market value
  read a lot like the fact pattern in past SEC actions against NFT
  projects marketed on scarcity/appreciation — worth an explicit read
  against Howey alongside Coin A, not assumed separate.
- If cards are earned through the same "contribution" mechanics as Coin C,
  the same nonprofit entanglement question in `AUDIT_NOTES.md` applies
  here too.
- Real celebrities, real coin brands/logos, or anything implying an
  endorsement is a separate right-of-publicity/trademark problem on top of
  the above — this is why Phase 1 uses original characters instead.

## 5. Migration path from Phase 1
`CardRegistry.mint()`, `.transfer()`, and `.ownedBy()` are the three
methods that would move behind an on-chain call. Everything in
`components/card/` and `app/cards/` reads through those methods, not
through storage directly — so the swap is contained to one file.
