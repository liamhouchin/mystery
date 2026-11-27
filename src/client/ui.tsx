"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Shared pieces of the case-file look. */

/**
 * The page. On a phone it is one column. On a wide screen the optional aside
 * (the plan of the house, the join code, extra controls) moves to a second
 * column beside the main content and stays in view while it scrolls.
 */
export function Board({
  children,
  blood = 0,
  aside,
}: {
  children: ReactNode;
  blood?: number;
  aside?: ReactNode;
}) {
  const gutter = {
    paddingLeft: "max(20px, env(safe-area-inset-left, 0px))",
    paddingRight: "max(20px, env(safe-area-inset-right, 0px))",
  };
  if (!aside) {
    return (
      <div className="relative min-h-screen overflow-x-hidden">
        <Blood level={blood} />
        <main
          className="relative z-10 mx-auto flex min-h-screen w-full max-w-[440px] flex-col gap-5 pb-10 pt-6 md:max-w-[600px] md:pt-12"
          style={gutter}
        >
          {children}
        </main>
      </div>
    );
  }
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <Blood level={blood} />
      <main
        className="relative z-10 mx-auto flex min-h-screen w-full max-w-[440px] flex-col gap-5 pb-10 pt-6 md:max-w-[600px] md:pt-12 lg:grid lg:max-w-[1040px] lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-x-14"
        style={gutter}
      >
        <div className="flex min-w-0 flex-col gap-5">{children}</div>
        <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-10">
          {aside}
        </aside>
      </main>
    </div>
  );
}

export function Title({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="m-0 text-[34px] font-normal leading-tight [text-wrap:balance] lg:text-[46px]">{children}</h1>
      <svg width="210" height="8" viewBox="0 0 210 8" fill="none" aria-hidden="true">
        <path d="M2 5c30-4 52 2 84-1s70-3 122 1" stroke="#ece8df" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      </svg>
      {sub ? <p className="m-0 mt-1 text-[15px] leading-relaxed text-chalk-dim lg:text-[17px]">{sub}</p> : null}
    </div>
  );
}

export function TopBar({ left, right }: { left?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex min-h-[28px] items-center justify-between gap-3 text-xs tracking-[0.16em]">
      <span>{left}</span>
      {right}
    </div>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-sm bg-paper px-3 pb-1 pt-1.5 text-xs tracking-[0.12em] text-ink">{children}</span>
  );
}

/** A sheet of paper pinned to the board, slightly crooked. */
export function Paper({
  children,
  label,
  stamp,
  tilt = -1.2,
  light = false,
  pin = false,
}: {
  children: ReactNode;
  label?: ReactNode;
  stamp?: string;
  tilt?: number;
  light?: boolean;
  pin?: boolean;
}) {
  return (
    <section
      className={`relative flex flex-col gap-3 px-5 pb-5 pt-6 text-ink shadow-card ${light ? "bg-paper-light" : "bg-paper"}`}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      {pin ? (
        <span aria-hidden="true" className="absolute -top-2 left-1/2 -ml-2 h-4 w-4 rounded-full bg-blood shadow-[0_2px_0_rgba(0,0,0,0.3)]" />
      ) : null}
      {stamp ? (
        <span className="absolute right-3 top-3 rotate-6 border-2 border-blood px-2 pb-0.5 pt-1 text-[11px] tracking-[0.14em] text-blood">
          {stamp}
        </span>
      ) : null}
      {label ? <span className="pr-28 text-xs tracking-[0.16em] text-blood">{label}</span> : null}
      {children}
    </section>
  );
}

export const Clue = ({ children }: { children: ReactNode }) => (
  <p className="m-0 text-[19px] leading-normal lg:text-[22px]">{children}</p>
);

export const Note = ({ children }: { children: ReactNode }) => (
  <p className="m-0 border-t border-dashed border-ink-soft pt-2.5 text-xs text-ink-soft">{children}</p>
);

export const Hint = ({ children }: { children: ReactNode }) => (
  <p className="m-0 text-[15px] leading-relaxed text-chalk-dim">{children}</p>
);

export function Button({
  children,
  onClick,
  primary = false,
  disabled = false,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  primary?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`min-h-[52px] w-full rounded-sm px-4 font-type text-[14px] tracking-[0.1em] transition-opacity disabled:cursor-not-allowed disabled:opacity-45 ${
        primary ? "border-0 bg-paper text-ink" : "border-[1.5px] border-chalk bg-board text-chalk"
      }`}
    >
      {children}
    </button>
  );
}

/** A secondary action that asks once before it acts. Prompts can't be used. */
export function ConfirmLink({ label, confirm, onConfirm }: { label: string; confirm: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="min-h-[44px] self-center bg-transparent font-type text-[13px] text-chalk-dim underline underline-offset-4">
        {label}
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <Hint>{confirm}</Hint>
      <div className="flex gap-2">
        <Button onClick={() => setAsking(false)}>Not yet</Button>
        <Button primary onClick={() => { setAsking(false); onConfirm(); }}>Yes</Button>
      </div>
    </div>
  );
}

export function Toggle({ label, children, light = false }: { label: string; children: ReactNode; light?: boolean }) {
  return (
    <details className={`group ${light ? "text-ink" : "text-chalk"}`}>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 text-[13px] tracking-[0.14em] text-chalk-dim">
        <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">▸</span>
        {label}
      </summary>
      <div className="mt-2 flex flex-col gap-3">{children}</div>
    </details>
  );
}

export const Problem = ({ children }: { children: ReactNode }) =>
  children ? (
    <p role="alert" className="m-0 border-l-2 border-blood bg-[rgba(156,43,34,0.15)] px-3 py-2 text-[15px] text-chalk">
      {children}
    </p>
  ) : null;

export function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  autoFocus,
  autoCapitalize,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  autoFocus?: boolean;
  autoCapitalize?: string;
}) {
  return (
    <label htmlFor={id} className="flex flex-col gap-2">
      <span className="text-xs tracking-[0.16em] text-chalk-dim">{label}</span>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        autoFocus={autoFocus}
        autoCapitalize={autoCapitalize}
        autoComplete="off"
        className="min-h-[50px] rounded-sm border-[1.5px] border-chalk-dim bg-[rgba(0,0,0,0.2)] px-3 font-type text-[17px] text-chalk placeholder:text-[#8f8b83] focus:border-paper focus:outline-none"
      />
    </label>
  );
}

export function Choices<T extends string | number>({
  name,
  label,
  options,
  value,
  onChange,
}: {
  name: string;
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-2 p-0 text-xs tracking-[0.16em] text-chalk-dim">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <label
              key={String(o.value)}
              className={`flex min-h-[46px] flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-sm px-3 text-[14px] ${
                checked ? "bg-paper text-ink" : "border-[1.5px] border-chalk-dim bg-board text-chalk"
              }`}
            >
              <input
                type="radio"
                name={name}
                id={`${name}-${o.value}`}
                checked={checked}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Lines that turn over slowly while something is being written. */
export function Turning({ lines, every = 2600 }: { lines: string[]; every?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % lines.length), every);
    return () => clearInterval(t);
  }, [lines.length, every]);
  return (
    <p aria-live="polite" className="m-0 text-center text-[20px] leading-snug">
      {lines[i]}
    </p>
  );
}

/**
 * Blood that builds through the night: none at the briefing, a few spots in
 * the first room, heaviest at the end. Decorative, behind the paper.
 */
export function Blood({ level }: { level: number }) {
  if (level <= 0) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 mx-auto max-w-[480px] md:max-w-[680px] lg:max-w-[1120px]">
      {level >= 1 ? (
        <svg viewBox="0 0 110 90" className="absolute right-0 top-[38%] h-[90px] w-[110px]">
          <g fill="#a01c1c">
            <circle cx="40" cy="40" r="11" /><circle cx="52" cy="33" r="6" /><circle cx="30" cy="52" r="5" />
            <circle cx="66" cy="22" r="3" /><circle cx="78" cy="14" r="2" /><circle cx="20" cy="66" r="2.5" />
            <circle cx="58" cy="56" r="2" /><circle cx="92" cy="30" r="1.5" />
          </g>
        </svg>
      ) : null}
      {level >= 2 ? (
        <svg viewBox="0 0 160 110" className="absolute left-[30%] top-0 h-[110px] w-[160px]">
          <g fill="#a01c1c">
            <path d="M0 0h150c-4 14-14 18-22 12-3 30-5 52-9 52s-5-24-8-46c-10 8-22 6-28-2-2 18-3 34-6 34s-4-18-6-32C54 26 30 22 22 10 14 16 4 10 0 0z" />
            <circle cx="119" cy="74" r="4" /><circle cx="71" cy="62" r="3" /><circle cx="140" cy="34" r="2.5" />
          </g>
        </svg>
      ) : null}
      {level >= 3 ? (
        <svg viewBox="0 0 170 150" className="absolute -left-4 top-[66%] h-[150px] w-[170px]">
          <g fill="#a01c1c">
            <circle cx="60" cy="80" r="24" /><circle cx="82" cy="66" r="14" /><circle cx="44" cy="100" r="12" />
            <ellipse cx="108" cy="46" rx="16" ry="5" transform="rotate(-38 108 46)" />
            <ellipse cx="134" cy="26" rx="10" ry="3" transform="rotate(-38 134 26)" />
            <ellipse cx="96" cy="104" rx="12" ry="4" transform="rotate(24 96 104)" />
            <circle cx="122" cy="116" r="4" /><circle cx="150" cy="12" r="3" /><circle cx="28" cy="126" r="5" />
            <circle cx="140" cy="70" r="2.5" /><path d="M56 100c2 18 2 34 5 34s3-16 4-34z" />
          </g>
        </svg>
      ) : null}
      {level >= 4 ? (
        <svg viewBox="0 0 220 320" className="absolute -right-6 top-[12%] h-[320px] w-[220px]">
          <g fill="#a01c1c">
            <circle cx="150" cy="70" r="38" /><circle cx="182" cy="96" r="24" /><circle cx="118" cy="92" r="20" />
            <circle cx="160" cy="118" r="18" />
            <ellipse cx="84" cy="52" rx="24" ry="7" transform="rotate(22 84 52)" />
            <ellipse cx="46" cy="34" rx="14" ry="4" transform="rotate(22 46 34)" />
            <ellipse cx="96" cy="136" rx="20" ry="6" transform="rotate(-30 96 136)" />
            <circle cx="60" cy="158" r="5" /><circle cx="20" cy="22" r="3.5" /><circle cx="104" cy="20" r="4" />
            <path d="M146 120c3 60 4 150 9 150s5-90 7-150z" /><path d="M176 112c2 40 3 90 6 90s4-50 5-90z" />
            <circle cx="155" cy="282" r="5" /><circle cx="182" cy="212" r="3.5" />
          </g>
        </svg>
      ) : null}
    </div>
  );
}

/** Blood level for a point in the evening: 0 at the brief, 4 from the last room on. */
export function bloodLevel(stage: string, roomIndex: number, roomCount: number): number {
  if (stage === "room") return Math.max(1, Math.ceil(((roomIndex + 1) / roomCount) * 4));
  if (stage === "voting" || stage === "reveal") return 4;
  return 0;
}
