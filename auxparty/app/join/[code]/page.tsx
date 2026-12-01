import Game from "../../../components/Game";

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <main className="min-h-screen bg-[#09090f] px-5 py-10 text-white">
      <div className="mx-auto max-w-2xl">
        <Game initialCode={code} />
      </div>
    </main>
  );
}