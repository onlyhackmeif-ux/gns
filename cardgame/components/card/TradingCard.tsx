"use client";

import type { CardDefinition, CardInstance } from "@/types/cards";
import { RARITY } from "@/lib/rarity";

interface TradingCardProps {
  definition: CardDefinition;
  instance?: CardInstance; // if present, renders as an owned copy (serial #, foil)
  onClick?: () => void;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES = {
  sm: "w-32 aspect-[5/7] text-[10px]",
  md: "w-48 aspect-[5/7] text-xs",
  lg: "w-64 aspect-[5/7] text-sm",
};

export function TradingCard({ definition, instance, onClick, size = "md" }: TradingCardProps) {
  const rarity = RARITY[definition.rarity];
  const isCreature = definition.type === "creature";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex flex-col overflow-hidden rounded-[10px] border text-left transition-transform duration-150 ease-out hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${SIZE_CLASSES[size]}`}
      style={{
        backgroundColor: rarity.tint,
        borderColor: rarity.seal,
        boxShadow: `0 0 0 1px ${rarity.seal}22, 0 8px 20px -8px ${rarity.seal}55`,
      }}
    >
      {/* Wax seal — the signature element, corner-stamped */}
      <div
        aria-hidden
        className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full border shadow-sm"
        style={{
          backgroundColor: rarity.seal,
          borderColor: "rgba(0,0,0,0.25)",
        }}
        title={rarity.label}
      >
        <span className="text-[9px] font-semibold uppercase tracking-tight text-white">
          {rarity.label[0]}
        </span>
      </div>

      {/* Cost */}
      <div
        aria-hidden
        className="absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-black/20 bg-[#12131C] font-mono font-semibold text-[#EDE6D3]"
      >
        {definition.stats.cost}
      </div>

      {/* Art placeholder — swap for real art per design once available */}
      <div
        className="mx-2 mt-9 flex flex-1 items-center justify-center rounded-[6px] border border-black/10"
        style={{ backgroundColor: "#12131C11" }}
      >
        <span className="px-2 text-center font-serif italic text-black/30">
          {definition.type}
        </span>
      </div>

      {/* Name + text */}
      <div className="flex flex-col gap-0.5 px-2 pb-2 pt-1.5">
        <span className="font-serif font-semibold leading-tight text-black/90">
          {definition.name}
        </span>
        <span className="leading-snug text-black/60">{definition.text}</span>
        {definition.flavor && (
          <span className="italic leading-snug text-black/40">{definition.flavor}</span>
        )}
      </div>

      {/* Attack/health */}
      {isCreature && (
        <div className="mt-auto flex items-center justify-between border-t border-black/10 px-2 py-1 font-mono font-semibold text-black/80">
          <span>{definition.stats.attack} ATK</span>
          <span>{definition.stats.health} HP</span>
        </div>
      )}

      {/* Serial / foil, only for an owned instance */}
      {instance && (
        <div className="flex items-center justify-between bg-black/5 px-2 py-1 font-mono text-black/50">
          <span>#{String(instance.serialNumber).padStart(6, "0")}</span>
          {instance.foil && <span>foil</span>}
        </div>
      )}
    </button>
  );
}
