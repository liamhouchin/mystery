import { Game } from "@/client/game";

export default function GamePage({ params }: { params: { code: string } }) {
  return <Game code={params.code.toUpperCase()} />;
}
