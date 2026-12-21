import { Game } from "@/client/game";

export default async function GamePage({ params }: { params: Promise<{ code: string }> }) {
  return <Game code={(await params).code.toUpperCase()} />;
}
