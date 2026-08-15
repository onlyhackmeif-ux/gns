/**
 * lib/combat-engine.ts
 *
 * A minimal, dependency-free turn-based combat engine: two players, a
 * board of summoned creatures each, energy to play cards, and combat
 * resolution with a handful of keywords. This is a rules kernel, not a
 * full game — designed to be extended (more keywords, spell effects,
 * matchmaking) without changing its shape.
 */

import type { CardDefinition, CardInstance, Keyword } from "@/types/cards";

export interface BoardCreature {
  tokenId: string;
  definition: CardDefinition;
  currentHealth: number;
  currentAttack: number;
  hasAttackedThisTurn: boolean;
  wardActive: boolean; // resets each of its controller's turns
  summonedThisTurn: boolean;
}

export interface PlayerState {
  id: string;
  health: number;
  maxEnergy: number;
  energy: number;
  hand: CardInstance[];
  deck: CardInstance[];
  board: BoardCreature[];
  graveyard: CardInstance[];
}

export type Phase = "draw" | "main" | "combat" | "end";

export interface GameState {
  turn: number;
  activePlayer: 0 | 1;
  phase: Phase;
  players: [PlayerState, PlayerState];
  log: string[];
  winner: string | null;
}

const START_HEALTH = 20;
const START_ENERGY = 1;
const MAX_ENERGY_CAP = 10;

export function createPlayerState(
  id: string,
  deck: CardInstance[]
): PlayerState {
  const shuffled = [...deck].sort(() => Math.random() - 0.5);
  return {
    id,
    health: START_HEALTH,
    maxEnergy: START_ENERGY,
    energy: START_ENERGY,
    hand: shuffled.splice(0, 5),
    deck: shuffled,
    board: [],
    graveyard: [],
  };
}

export function createGame(
  playerAId: string,
  deckA: CardInstance[],
  playerBId: string,
  deckB: CardInstance[]
): GameState {
  return {
    turn: 1,
    activePlayer: 0,
    phase: "draw",
    players: [createPlayerState(playerAId, deckA), createPlayerState(playerBId, deckB)],
    log: [`${playerAId} vs ${playerBId} — game start.`],
    winner: null,
  };
}

function has(keywords: Keyword[], k: Keyword) {
  return keywords.includes(k);
}

/** Draw phase: untap board, refresh energy (capped), draw a card. */
export function startTurn(state: GameState): GameState {
  const player = state.players[state.activePlayer];
  player.maxEnergy = Math.min(player.maxEnergy + 1, MAX_ENERGY_CAP);
  player.energy = player.maxEnergy;
  player.board.forEach((c) => {
    c.hasAttackedThisTurn = false;
    c.summonedThisTurn = false;
    c.wardActive = has(c.definition.keywords, "ward");
  });

  const drawn = player.deck.shift();
  if (drawn) {
    player.hand.push(drawn);
    state.log.push(`${player.id} draws ${drawn.tokenId}.`);
  } else {
    state.log.push(`${player.id} has no cards left to draw — fatigue.`);
    player.health -= 1;
  }

  state.phase = "main";
  return state;
}

/** Play a creature from hand onto the board, paying its energy cost. */
export function summonCreature(
  state: GameState,
  cardInstance: CardInstance,
  definitions: Record<string, CardDefinition>
): GameState {
  const player = state.players[state.activePlayer];
  const def = definitions[cardInstance.designId];

  if (def.type !== "creature") {
    throw new Error(`${def.name} is not a creature card.`);
  }
  if (player.energy < def.stats.cost) {
    throw new Error(`Not enough energy to summon ${def.name}.`);
  }

  player.energy -= def.stats.cost;
  player.hand = player.hand.filter((c) => c.tokenId !== cardInstance.tokenId);
  player.board.push({
    tokenId: cardInstance.tokenId,
    definition: def,
    currentHealth: def.stats.health ?? 1,
    currentAttack: def.stats.attack ?? 0,
    hasAttackedThisTurn: false,
    wardActive: has(def.keywords, "ward"),
    summonedThisTurn: true,
  });

  state.log.push(`${player.id} summons ${def.name}.`);
  return state;
}

/** Resolve one attack: attacker's tokenId hits either a defender creature
 *  tokenId, or "face" for the opposing player directly. */
export function declareAttack(
  state: GameState,
  attackerTokenId: string,
  target: { tokenId: string } | "face"
): GameState {
  const attackerIdx = state.activePlayer;
  const defenderIdx = attackerIdx === 0 ? 1 : 0;
  const attackerPlayer = state.players[attackerIdx];
  const defenderPlayer = state.players[defenderIdx];

  const attacker = attackerPlayer.board.find((c) => c.tokenId === attackerTokenId);
  if (!attacker) throw new Error("Attacker not found on board.");
  if (attacker.hasAttackedThisTurn) throw new Error("This creature already attacked.");
  if (attacker.summonedThisTurn && !has(attacker.definition.keywords, "swift")) {
    throw new Error("This creature has summoning sickness (no Swift).");
  }

  const guards = defenderPlayer.board.filter((c) => has(c.definition.keywords, "guard"));
  if (guards.length > 0) {
    const targetingGuard =
      target !== "face" && guards.some((g) => g.tokenId === target.tokenId);
    if (!targetingGuard) {
      throw new Error("A Guard creature must be attacked first.");
    }
  }

  attacker.hasAttackedThisTurn = true;

  if (target === "face") {
    defenderPlayer.health -= attacker.currentAttack;
    state.log.push(
      `${attacker.definition.name} attacks ${defenderPlayer.id} directly for ${attacker.currentAttack}.`
    );
  } else {
    const defender = defenderPlayer.board.find((c) => c.tokenId === target.tokenId);
    if (!defender) throw new Error("Defending creature not found.");

    applyDamage(defender, attacker.currentAttack);
    applyDamage(attacker, defender.currentAttack);

    if (has(attacker.definition.keywords, "drain")) {
      attackerPlayer.health = Math.min(START_HEALTH * 2, attackerPlayer.health + attacker.currentAttack);
    }

    state.log.push(
      `${attacker.definition.name} (${attacker.currentAttack}/${attacker.currentHealth}) trades with ${defender.definition.name} (${defender.currentAttack}/${defender.currentHealth}).`
    );

    sweepDead(attackerPlayer);
    sweepDead(defenderPlayer);
  }

  checkWinner(state);
  return state;
}

function applyDamage(creature: BoardCreature, amount: number) {
  if (creature.wardActive && amount > 0) {
    creature.wardActive = false;
    return; // ward absorbs the first hit this turn cycle entirely
  }
  creature.currentHealth -= amount;
}

function sweepDead(player: PlayerState) {
  const survivors = player.board.filter((c) => c.currentHealth > 0);
  const dead = player.board.filter((c) => c.currentHealth <= 0);
  dead.forEach((c) => {
    if (has(c.definition.keywords, "echo")) {
      // Echo: a dead creature deals its attack to the opposing face once more.
      // (Left as a hook — wire to the opposing player in the caller if desired.)
    }
  });
  player.board = survivors;
}

function checkWinner(state: GameState) {
  const [a, b] = state.players;
  if (a.health <= 0 && b.health <= 0) state.winner = "draw";
  else if (a.health <= 0) state.winner = b.id;
  else if (b.health <= 0) state.winner = a.id;
}

/** End the active player's turn and hand control to the other player. */
export function endTurn(state: GameState): GameState {
  state.phase = "end";
  state.log.push(`${state.players[state.activePlayer].id} ends their turn.`);
  state.activePlayer = state.activePlayer === 0 ? 1 : 0;
  state.turn += 1;
  return startTurn(state);
}
