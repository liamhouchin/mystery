import { grantCheckout } from "@/server/entitlements";
import { providerFor } from "@/server/payments";

export const dynamic = "force-dynamic";

/** Payment providers call this. The provider verifies its own signature. Off unless PAYMENTS_MODE=live. */
export async function POST(req: Request) {
  const provider = providerFor();
  if (!provider || provider.name === "test") return new Response(null, { status: 404 });
  try {
    const grant = await provider.handleWebhook(req);
    if (grant) await grantCheckout(grant);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 400 });
  }
}
