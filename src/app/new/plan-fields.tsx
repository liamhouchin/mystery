"use client";

import { timeZones } from "@/client/events";
import { Field } from "@/client/ui";

export type PlanDetails = { title: string; date: string; time: string; timeZone: string; venue: string; notes: string };

const input = "min-h-[50px] w-full rounded-md border border-line bg-surface px-3.5 font-sans text-base text-text focus:border-text focus:outline-none";

/** Date, time and place for a party planned ahead. Shared by setup and the host's edit form. */
export function PlanFields({ value, onChange }: { value: PlanDetails; onChange: (v: PlanDetails) => void }) {
  const set = (k: keyof PlanDetails) => (v: string) => onChange({ ...value, [k]: v });
  return (
    <div className="plan-fields flex w-full flex-col gap-4 text-left">
      <Field id="plan-title" label="Name your party" value={value.title} onChange={set("title")} maxLength={60} placeholder="Murder at Liam’s" />
      <div className="pair">
        <label className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold">Date</span>
          <input id="plan-date" type="date" className={input} value={value.date} onChange={e => set("date")(e.target.value)} />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold">Time</span>
          <input id="plan-time" type="time" className={input} value={value.time} onChange={e => set("time")(e.target.value)} />
        </label>
      </div>
      <label className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold">Time zone</span>
        <select id="plan-zone" className={input} value={value.timeZone} onChange={e => set("timeZone")(e.target.value)}>
          {timeZones(value.timeZone).map(z => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}
        </select>
      </label>
      <Field id="plan-venue" label="Where (optional)" value={value.venue} onChange={set("venue")} maxLength={120} placeholder="Our place" />
      <label className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold">Notes for guests (optional)</span>
        <textarea id="plan-notes" className={`${input} py-3`} rows={3} maxLength={300} value={value.notes}
          onChange={e => set("notes")(e.target.value)} placeholder="Dress for the 1920s. Bring a snack." />
      </label>
      <p className="text-sm text-muted">Anyone with the link sees these details and the first names of who replied.</p>
    </div>
  );
}
