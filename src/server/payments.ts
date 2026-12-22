import { z } from "zod";
import { PASS_PRODUCT, type Product } from "./tiers";

/** A payment we have verified. Granting it is idempotent on checkoutId. */
export type VerifiedGrant = { profileId: string; checkoutId: string; provider: "test" | "stripe"; days: number };

export interface PaymentProvider {
  readonly name: "test" | "stripe";
  /** Where to send the buyer. Relative for the test provider. */
  createCheckout(profile: { id: string; email?: string | null }, product: Product): Promise<string>;
  /** Verify the provider's signature, then return what was bought. Null means "not a purchase we act on". */
  handleWebhook(request: Request): Promise<VerifiedGrant | null>;
}

/** Local only. The "checkout" is a page of ours that says TEST and grants the pass when pressed. */
export const testProvider: PaymentProvider = {
  name: "test",
  async createCheckout(_profile, product) {
    return `/account/checkout?product=${product.id}&c=${crypto.randomUUID()}`;
  },
  async handleWebhook() {
    return null;
  },
};

/**
 * Stripe plugs in here. Implement PaymentProvider, with no SDK required:
 *  - createCheckout: POST a Checkout Session (mode=payment, price for PASS_PRODUCT, client_reference_id=profile.id,
 *    success_url=/account) with fetch and the secret key, and return session.url.
 *  - handleWebhook: read the raw body, verify the Stripe-Signature HMAC with the signing secret and a timestamp
 *    tolerance, accept only checkout.session.completed with payment_status=paid, and return
 *    { profileId: client_reference_id, checkoutId: session.id, provider: "stripe", days: PASS_PRODUCT.days }.
 * Then return it from providerFor() when PAYMENTS_MODE=live. Do not add Stripe keys to the repo.
 */
export const stripeStub: PaymentProvider | null = null;

type Env = Record<string, string | undefined>;

/** Test checkout never runs on the live site, even if PAYMENTS_MODE=test is set there: anyone could grant a pass. */
const isTestMode = (env: Env) => env.PAYMENTS_MODE === "test" && env.VERCEL_ENV !== "production"
  && (env.NODE_ENV !== "production" || env.VERCEL_ENV === "preview");

export function providerFor(env: Env = process.env): PaymentProvider | null {
  if (isTestMode(env)) return testProvider;
  if (env.PAYMENTS_MODE === "live") return stripeStub;
  return null;
}

/**
 * Completes a test checkout. Refused unless PAYMENTS_MODE=test and someone is signed in.
 * `grant` writes the pass and must be idempotent on checkout id.
 */
export async function completeTestCheckout(
  env: Env, profileId: string | null, checkoutId: unknown,
  grant: (g: VerifiedGrant) => Promise<{ created: boolean; mine: boolean }>,
): Promise<"granted" | "already" | "refused"> {
  if (!isTestMode(env) || !profileId) return "refused";
  if (!z.string().uuid().safeParse(checkoutId).success) return "refused";
  const r = await grant({ profileId, checkoutId: "test_" + checkoutId, provider: "test", days: PASS_PRODUCT.days });
  return r.created ? "granted" : r.mine ? "already" : "refused";
}
