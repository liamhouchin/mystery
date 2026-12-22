import { invitation } from "@/server/invitation";
import { Game } from "@/client/game";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  return invitation("game", (await params).code);
}

export default async function GamePage({ params }: { params: Promise<{ code: string }> }) {
  return <Game code={(await params).code.toUpperCase()} />;
}
