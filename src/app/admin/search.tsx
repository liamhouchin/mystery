"use client";

import { useActionState } from "react";
import { managePass } from "./actions";

export default function Search() {
  const [state, action, pending] = useActionState(managePass, { email: "", found: false, active: false, message: "" });
  return <>
    <form action={action} className="grid gap-2">
      <label htmlFor="address">Find an account by email</label>
      <input required id="address" type="email" name="email" className="p-3 text-black" />
      <button disabled={pending}>Find account</button>
    </form>
    <p role="status">{state.message}</p>
    {state.found && <form action={action}>
      <input type="hidden" name="email" value={state.email} />
      <p className="mb-3 break-all">{state.email} · {state.active ? "Active pass" : "No active pass"}</p>
      <button name="intent" value={state.active ? "remove" : "give"} disabled={pending}>
        {state.active ? "Remove free pass" : "Give a seven-day pass"}
      </button>
    </form>}
  </>;
}
