import { Television } from "@/client/television";

export default async function TVPage({ params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase();
  return <Television key={code} code={code} />;
}
