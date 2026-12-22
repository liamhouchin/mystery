import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import { presetById } from "@/lib/engine/settings";
import { deps } from "./http";
import { normaliseCode } from "./tokens";

// Only preset art and names can appear in public previews, including private card links.
const art = new Set(["manor", "penthouse", "castle", "hollywood", "night-train", "ocean-liner", "ski-lodge"]);

export async function invitation(kind: "event" | "game", raw: string): Promise<Metadata> {
  const code = normaliseCode(raw);
  let id: string | undefined;
  try {
    if (kind === "event" && /^[A-Z0-9]{8}$/.test(code)) {
      id = (await deps().store.eventByCode(code))?.setup.settingId;
    } else if (kind === "game" && /^[A-Z0-9]{6}$/.test(code)) {
      id = (await deps().store.gameByCode(code))?.config.setting.id;
    }
  } catch {
    // An unavailable store should still yield a usable general invitation.
  }
  const setting = id && presetById(id);
  const title = `You’re invited · ${BRAND.name}`;
  const description = (setting ? setting.name + ". " : "") +
    (kind === "event" ? "Open your murder mystery invitation." : "Join the murder mystery on your phone.");
  const image = {
    url: `${BRAND.origin}/og/${id && art.has(id) ? id : "invite"}.jpg`,
    width: 1200, height: 630, alt: "You’re invited to a murder mystery",
  };
  return {
    title, description, robots: { index: false, follow: false },
    openGraph: { title, description, images: [image], type: "website", siteName: BRAND.name },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
