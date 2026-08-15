"use client";

import { useMemo, useState } from "react";
import type { CardDefinition, CardInstance, Rarity } from "@/types/cards";
import { RARITY, RARITY_ORDER } from "@/lib/rarity";
import { TradingCard } from "./TradingCard";

interface CardGalleryProps {
  definitions: Record<string, CardDefinition>;
  instances: CardInstance[]; // the collection being displayed
  onSelect?: (instance: CardInstance) => void;
}

export function CardGallery({ definitions, instances, onSelect }: CardGalleryProps) {
  const [activeFilter, setActiveFilter] = useState<Rarity | "all">("all");

  const filtered = useMemo(() => {
    if (activeFilter === "all") return instances;
    return instances.filter((i) => definitions[i.designId]?.rarity === activeFilter);
  }, [instances, definitions, activeFilter]);

  const countsByRarity = useMemo(() => {
    const counts: Partial<Record<Rarity, number>> = {};
    for (const i of instances) {
      const r = definitions[i.designId]?.rarity;
      if (r) counts[r] = (counts[r] ?? 0) + 1;
    }
    return counts;
  }, [instances, definitions]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <FilterPill
          active={activeFilter === "all"}
          onClick={() => setActiveFilter("all")}
          color="#12131C"
        >
          All ({instances.length})
        </FilterPill>
        {RARITY_ORDER.map((r) => (
          <FilterPill
            key={r}
            active={activeFilter === r}
            onClick={() => setActiveFilter(r)}
            color={RARITY[r].seal}
          >
            {RARITY[r].label} ({countsByRarity[r] ?? 0})
          </FilterPill>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-black/40">
          No cards here yet. Open a pack to start your collection.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filtered.map((instance) => {
            const def = definitions[instance.designId];
            if (!def) return null;
            return (
              <TradingCard
                key={instance.tokenId}
                definition={def}
                instance={instance}
                size="sm"
                onClick={() => onSelect?.(instance)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function FilterPill({
  active,
  onClick,
  color,
  children,
}: {
  active: boolean;
  onClick: () => void;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border px-3 py-1 text-xs font-medium transition-colors"
      style={{
        borderColor: color,
        backgroundColor: active ? color : "transparent",
        color: active ? "#fff" : color,
      }}
    >
      {children}
    </button>
  );
}
