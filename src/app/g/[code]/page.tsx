import type { Metadata } from "next";
import { Game } from "@/client/game";
import { BRAND } from "@/lib/brand";
import { deps } from "@/server/http";
import { normaliseCode } from "@/server/tokens";

/** Settings with their own link-preview picture in public/og. Anything else gets the cast. */
const PREVIEWS = new Set(["manor", "castle", "hollywood", "night-train", "ocean-liner", "ski-lodge"]);

/** The game's ready-made setting, or null when there is none or the lookup fails. */
async function settingOf(code: string): Promise<{ id: string; name: string } | null> {
  try {
    const game = await deps().store.gameByCode(normaliseCode(code));
    return game && typeof game.config.setting === "object" ? game.config.setting : null;
  } catch {
    return null; // No store configured, or it is unreachable: use the general invitation.
  }
}

/**
 * What a messaging app shows when the host sends this link: the setting's
 * picture and an invitation. Only the setting is read. Never put anything
 * from the story or a guest here; the preview is public to whoever has the link.
 */
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const setting = await settingOf((await params).code);
  const title = `You're invited · ${BRAND.name}`;
  const description = `${setting ? `${setting.name}. ` : ""}A murder mystery for tonight. Tap to join and type your first name.`;
  const image = {
    url: `/og/${setting && PREVIEWS.has(setting.id) ? setting.id : "invite"}.jpg`,
    width: 1200,
    height: 630,
    alt: "You're invited to a murder mystery",
  };
  return {
    title,
    description,
    openGraph: { title, description, images: [image], type: "website", siteName: BRAND.name },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function GamePage({ params }: { params: Promise<{ code: string }> }) {
  return <Game code={(await params).code.toUpperCase()} />;
}
