import Link from 'next/link';

export default function Home() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold text-[#12131C]">
          GNS Card Game
        </h1>
        <p className="text-black/70">
          Welcome to the blockchain-based trading card game
        </p>
      </header>

      <div className="flex gap-4">
        <Link
          href="/cards"
          className="rounded-full bg-[#12131C] px-5 py-2 text-sm font-medium text-[#EDE6D3] transition-opacity hover:opacity-90"
        >
          View Cards
        </Link>
      </div>
    </main>
  );
}
