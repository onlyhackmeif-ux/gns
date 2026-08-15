"use client";

import { useMemo, useState } from "react";
import { CardGallery } from "@/components/card/CardGallery";
import { CardRegistry } from "@/lib/card-registry";
import { SAMPLE_CARDS } from "@/lib/sample-cards";
import type { CardInstance } from "@/types/cards";

const DEMO_OWNER = "you"; // replace with real session/wallet id once auth exists

export default function CardsPage() {
  const registry = useMemo(() => {
    const r = new CardRegistry();
    SAMPLE_CARDS.forEach((def) => r.registerDefinition(def));
    return r;
  }, []);

  const definitions = useMemo(
    () => Object.fromEntries(SAMPLE_CARDS.map((d) => [d.designId, d])),
    []
  );

  const [collection, setCollection] = useState<CardInstance[]>([]);

  function openPack() {
    const pulled = registry.mintPack(DEMO_OWNER, 5);
    setCollection((prev) => [...prev, ...pulled]);
  }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-2xl font-semibold text-[#12131C]">
          Your Collection
        </h1>
        <p className="text-sm text-black/50">
          {collection.length} card{collection.length === 1 ? "" : "s"} sealed to your account.
        </p>
      </header>

      <button
        type="button"
        onClick={openPack}
        className="w-fit rounded-full bg-[#12131C] px-5 py-2 text-sm font-medium text-[#EDE6D3] transition-opacity hover:opacity-90"
      >
        Open a pack (5 cards)
      </button>

      <CardGallery definitions={definitions} instances={collection} />
    </main>
  );
}
