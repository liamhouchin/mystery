import { catalog } from "@/server/stories";
import NewGame from "./setup";

export const dynamic = "force-dynamic";

export default function Page() {
  return <NewGame stories={catalog()} />;
}
