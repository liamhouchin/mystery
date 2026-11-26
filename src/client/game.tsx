"use client";

import type { ReactNode } from "react";
import { BriefScreen, RoomScreen } from "./screens/play";
import { GeneratingScreen, LobbyScreen } from "./screens/lobby";
import { JoinScreen, LoadingScreen, NotFoundScreen, PendingScreen, RejoinScreen } from "./screens/entry";
import { RevealScreen, VotingScreen } from "./screens/end";
import type { GuestScreenProps, GuestView } from "./types";
import { useGame } from "./useGame";

/** One address per game. Whatever the stage, this page shows it. */
export function Game({ code }: { code: string }) {
  const g = useGame(code);
  const { view: v } = g;

  if (g.notFound) return <NotFoundScreen />;
  if (!v) return <LoadingScreen />;

  let screen: ReactNode;
  if (v.auth === "none") {
    screen = v.stage === "lobby" ? <JoinScreen v={v} onDone={g.refresh} /> : <RejoinScreen v={v} onDone={g.refresh} />;
  } else if (v.auth === "pending") {
    screen = <PendingScreen v={v} />;
  } else {
    const props: GuestScreenProps = { v, act: g.act, busy: g.busy, actionError: g.actionError };
    screen = (
      <>
        <Knocks v={v} act={g.act} />
        {v.stage === "lobby" ? <LobbyScreen {...props} />
          : v.stage === "generating" ? <GeneratingScreen {...props} />
          : v.stage === "briefs" ? <BriefScreen {...props} />
          : v.stage === "room" ? <RoomScreen {...props} />
          : v.stage === "voting" ? <VotingScreen {...props} />
          : <RevealScreen {...props} />}
      </>
    );
  }

  return (
    <>
      {g.reconnecting ? (
        <div role="status" className="fixed left-1/2 z-50 -translate-x-1/2 rounded-sm bg-paper px-3 pb-1 pt-1.5 text-xs tracking-[0.12em] text-ink shadow-card" style={{ top: "calc(env(safe-area-inset-top, 0px) + 8px)" }}>
          RECONNECTING...
        </div>
      ) : null}
      {screen}
    </>
  );
}

/** Guests asking to come back in, shown to whoever may let them. */
function Knocks({ v, act }: { v: GuestView; act: GuestScreenProps["act"] }) {
  if (!v.rejoinRequests.length) return null;
  return (
    <div className="sticky z-40 mx-auto flex w-full max-w-[440px] flex-col gap-2 px-5 pt-3" style={{ top: "env(safe-area-inset-top, 0px)" }}>
      {v.rejoinRequests.map((g) => (
        <div key={g.id} role="alert" className="flex flex-col gap-2 bg-paper p-3 text-ink shadow-card">
          <p className="m-0 text-[15px]">{g.name} is asking to come back in.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => act("/rejoin/answer", { guestId: g.id, approve: false })} className="min-h-[44px] flex-1 border-[1.5px] border-ink bg-transparent font-type text-[13px] tracking-[0.1em] text-ink">
              REFUSE
            </button>
            <button type="button" onClick={() => act("/rejoin/answer", { guestId: g.id, approve: true })} className="min-h-[44px] flex-1 border-0 bg-blood font-type text-[13px] tracking-[0.1em] text-paper">
              LET {g.name.toUpperCase()} IN
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
