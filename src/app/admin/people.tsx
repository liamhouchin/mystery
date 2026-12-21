"use client";

import { useActionState } from "react";
import { addAdmin, compPass, removeAdmin, type Note } from "./actions";

const none: Note = { message: "" };

export default function People({ admins, pending, me }: { admins: string[]; pending: string[]; me: string }) {
  const [added, add, adding] = useActionState(addAdmin, none);
  const [removed, remove, removing] = useActionState(removeAdmin, none);
  const [comped, comp, comping] = useActionState(compPass, none);
  return <>
    <section className="grid gap-2">
      <h2>Admins</h2>
      <ul className="grid gap-2">
        {admins.map(email => <li key={email} className="flex items-center justify-between gap-2 break-all">
          <span>{email}</span>
          {email !== me && <form action={remove}><input type="hidden" name="email" value={email} />
            <button disabled={removing}>Remove</button></form>}
        </li>)}
        {pending.map(email => <li key={email} className="flex items-center justify-between gap-2 break-all">
          <span>{email} · waiting for sign-in</span>
          <form action={remove}><input type="hidden" name="email" value={email} /><button disabled={removing}>Cancel</button></form>
        </li>)}
      </ul>
      <form action={add} className="grid gap-2">
        <label htmlFor="admin-email">Add an admin by email</label>
        <input required id="admin-email" type="email" name="email" className="p-3 text-black" />
        <button disabled={adding}>Add admin</button>
      </form>
      <p role="status">{added.message || removed.message}</p>
    </section>
    <form action={comp} className="grid gap-2">
      <label htmlFor="comp-email">Give a pass by email</label>
      <input required id="comp-email" type="email" name="email" className="p-3 text-black" />
      <label htmlFor="comp-days">Days</label>
      <input id="comp-days" name="days" type="number" min={1} max={365} defaultValue={7} className="p-3 text-black" />
      <button disabled={comping}>Give pass</button>
      <p role="status">{comped.message}</p>
    </form>
  </>;
}
