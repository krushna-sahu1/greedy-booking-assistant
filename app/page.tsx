export default function Home() {
  return (
    <main className="mx-auto max-w-[1248px] px-6 py-24">
      <p className="text-muted">Theme check</p>
      <h1 className="font-display-heading mt-2 text-[54px]">Pick your first jump</h1>
      <p className="mt-4 max-w-prose text-[19px] text-ink-2">
        Homepage copy and chat widget come in the next steps.
      </p>
      <div className="mt-8 flex gap-3">
        <button className="btn bg-dark text-white hover:bg-black">Ask us anything</button>
        <button className="btn border border-line bg-white text-ink hover:border-ink">Destinations</button>
      </div>
    </main>
  );
}
