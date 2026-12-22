"use client";

import { useEffect, useState, type ReactNode } from "react";
import { PRESETS } from "@/lib/engine/settings";
import { BRAND } from "@/lib/brand";
import { SettingScene } from "./scenes";

/** Shared pieces of the dossier look. */

/**
 * The page. On a phone it is one column. On a wide screen the optional aside
 * (the plan of the house, the join code, extra controls) sits in a second
 * column beside the main content and stays in view while it scrolls.
 */
export function Board({ children, blood = 0, aside, settingName }: {
  children: ReactNode;
  blood?: number;
  aside?: ReactNode;
  settingName?: string;
}) {
  const setting = settingName && PRESETS.find(p => p.name === settingName);
  const gutter = {
    paddingLeft: "max(20px, env(safe-area-inset-left, 0px))",
    paddingRight: "max(20px, env(safe-area-inset-right, 0px))",
  };
  return (
    <div className={`relative min-h-screen overflow-x-hidden ${settingName ? "case-board" : ""}`}>
      {settingName === "Ski lodge" ? (
        <div className="lobby-scene" aria-hidden="true" style={{ backgroundImage: "url(/art/ski-lodge.webp)" }} />
      ) : settingName ? (
        <div className="lobby-scene" aria-hidden="true"><SettingScene id={setting ? setting.id : "manor"} /></div>
      ) : null}
      <Blood level={blood} />
      {aside ? (
        <main
          className="relative z-10 mx-auto flex min-h-screen w-full max-w-[440px] flex-col gap-5 pb-10 pt-6 md:max-w-[600px] md:pt-12 lg:grid lg:max-w-[1040px] lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-x-14"
          style={gutter}
        >
          <div className="flex min-w-0 flex-col gap-5">{children}</div>
          <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-10">{aside}</aside>
        </main>
      ) : (
        <main
          className="relative z-10 mx-auto flex min-h-screen w-full max-w-[440px] flex-col gap-5 pb-10 pt-6 md:max-w-[600px] md:pt-12"
          style={gutter}
        >
          {children}
        </main>
      )}
    </div>
  );
}

export const Label = ({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "red" | "amber" }) => (
  <span
    className={`font-mono text-xs uppercase tracking-[0.1em] ${tone === "red" ? "text-red" : tone === "amber" ? "text-amber" : "text-muted"}`}
  >
    {children}
  </span>
);

export function Title({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="m-0 font-display text-[38px] font-bold leading-[1.05] tracking-[-0.01em] [text-wrap:balance] lg:text-[48px]">
        {children}
      </h1>
      {sub ? <p className="m-0 text-[15px] leading-relaxed text-muted lg:text-[17px]">{sub}</p> : null}
    </div>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark font-display">
      <span aria-hidden="true" className="brand-mark" />
      {BRAND.name}
    </span>
  );
}

/** The strip along the top: who you are on the left, where the evening is on the right. */
export function TopBar({ name, right, children }: { name?: string; right?: ReactNode; children?: ReactNode }) {
  return (
    <div className="player-bar flex min-h-[30px] items-center justify-between gap-3">
      {name ? (
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
          <span className="flex max-[399px]:hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-raised text-xs font-semibold">
            {initials(name)}
          </span>
          <span className="truncate">{name}</span>
        </span>
      ) : (
        <Wordmark />
      )}
      {children}
      {right ? <span className="shrink-0 font-mono text-xs tracking-[0.08em] text-muted">{right}</span> : null}
    </div>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** The main sheet on a screen: light paper with a red edge along the top. */
export function Sheet({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 case-paper border-t-4 border-red bg-paper px-5 pb-5 pt-4 text-ink">
      <span className="font-mono text-xs uppercase tracking-[0.1em] text-red-deep">{label}</span>
      {children}
    </section>
  );
}

/** A quieter box on the desk itself. */
export function Panel({ label, tone, children }: { label?: ReactNode; tone?: "muted" | "red" | "amber"; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-md border border-line bg-desk px-4 py-3.5">
      {label ? <Label tone={tone}>{label}</Label> : null}
      {children}
    </section>
  );
}

/** Text set large on a sheet: a clue, a line to read aloud. Names and times are marked. */
export function Clue({ children, names = [] }: { children: string; names?: string[] }) {
  return (
    <p className="m-0 font-display text-[21px] font-medium leading-[1.38] lg:text-[23px]">
      <Marked text={children} names={names} />
    </p>
  );
}

const TIME = String.raw`\b(?:[01]?\d|2[0-3])[:.][0-5]\d\b|\b(?:half past|quarter past|quarter to) (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b`;

/** Marks guests' names and times of night in a piece of text, the way you would with a highlighter. */
export function Marked({ text, names, dark = false }: { text: string; names: string[]; dark?: boolean }) {
  const clean = names.filter(Boolean).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`(${TIME}${clean.length ? `|\\b(?:${clean.join("|")})\\b` : ""})`, "gi");
  const nameOnly = clean.length ? new RegExp(`^(?:${clean.join("|")})$`, "i") : null;
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return p;
        const isName = !!nameOnly && nameOnly.test(p);
        if (dark) return <strong key={i} className={isName ? "font-semibold text-text" : "font-semibold text-amber"}>{p}</strong>;
        return (
          <mark key={i} className={`rounded-[2px] px-[3px] text-ink ${isName ? "bg-mark-name" : "bg-mark-time"}`}>
            {p}
          </mark>
        );
      })}
    </>
  );
}

export function Numbered({ items, names = [] }: { items: string[]; names?: string[] }) {
  return (
    <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
      {items.map((t, i) => (
        <li key={i} className="flex items-baseline gap-2.5 text-base leading-relaxed">
          <span className="font-semibold text-amber">{i + 1}</span>
          <span>
            <Marked text={t} names={names} dark />
          </span>
        </li>
      ))}
    </ol>
  );
}

export const Hint = ({ children }: { children: ReactNode }) => (
  <p className="m-0 text-[15px] leading-relaxed text-muted">{children}</p>
);

export function Button({
  children,
  onClick,
  kind = "secondary",
  disabled = false,
  type = "button",
  name,
  value,
  formNoValidate,
}: {
  children: ReactNode;
  onClick?: () => void;
  /** One primary per screen. Secondary is outlined, quiet is text only, danger is for deleting. */
  kind?: "primary" | "secondary" | "light" | "quiet" | "danger";
  disabled?: boolean;
  type?: "button" | "submit";
  name?: string;
  value?: string;
  formNoValidate?: boolean;
}) {
  const look =
    kind === "primary"
      ? "primary-action border-0 bg-amber text-ink"
      : kind === "light"
        ? "border-0 bg-text text-desk"
        : kind === "quiet"
          ? "border-0 bg-transparent text-muted underline underline-offset-4 hover:text-text"
          : kind === "danger"
            ? "border border-red bg-transparent text-[#ff918a]"
            : "border border-line-strong bg-transparent text-text hover:bg-surface";
  return (
    <button
      type={type}
      name={name}
      value={value}
      formNoValidate={formNoValidate}
      onClick={onClick}
      disabled={disabled}
      className={`min-h-[52px] w-full rounded-md px-4 font-sans text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:border-0 disabled:bg-raised disabled:text-faint disabled:no-underline ${look}`}
    >
      {children}
    </button>
  );
}

export function Toggle({ label, children, open }: { label: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="group rounded-md border border-line bg-desk" open={open}>
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-medium">
        {label}
        <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="flex flex-col gap-3 border-t border-line px-4 py-3.5 text-[15px] leading-relaxed">{children}</div>
    </details>
  );
}

/** An error: a tinted callout with a red rule down the left edge. */
export const Problem = ({ children }: { children: ReactNode }) =>
  children ? (
    <p role="alert" className="m-0 rounded-[4px] border-l-4 border-red bg-red-wash px-3.5 py-3 text-[15px] leading-snug">
      {children}
    </p>
  ) : null;

/** Good news or a neutral note, in the same shape as Problem but green. */
export const Notice = ({ children }: { children: ReactNode }) =>
  children ? (
    <p role="status" className="m-0 rounded-[4px] border-l-4 border-[#6f8a6f] bg-[#222b23] px-3.5 py-3 text-[15px] leading-snug">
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
  dashed = false,
}: {
  id: string;
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  autoFocus?: boolean;
  autoCapitalize?: string;
  dashed?: boolean;
}) {
  const input = (
    <input
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      maxLength={maxLength}
      autoFocus={autoFocus}
      autoCapitalize={autoCapitalize}
      autoComplete="off"
      aria-label={label ? undefined : placeholder}
      className={`field ${dashed ? "border-dashed" : ""}`}
    />
  );
  if (!label) return input;
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5">
      <span className="field-label">{label}</span>
      {input}
    </label>
  );
}

/** A row of joined buttons for picking one small value. */
export function Segmented<T extends string | number>({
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
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className="field-label mb-2 p-0">{label}</legend>
      <div className="segmented flex gap-1 rounded-[8px] border border-line-strong bg-desk p-1">
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <label
              key={String(o.value)}
              className={`choice flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-[5px] px-2 text-[15px] ${
                checked ? "bg-[#692f35] font-semibold text-[#f3e8d4] shadow-[inset_0_0_0_1px_#d8c6a566]" : "text-muted hover:text-text"
              }`}
            >
              <input type="radio" name={name} id={`${name}-${o.value}`} checked={checked} onChange={() => onChange(o.value)} className="sr-only" />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Rounded choices that wrap, for quick picks with a write-your-own at the end. */
export function Chips({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: { value: string; label: string; dashed?: boolean }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const checked = o.value === value;
        return (
          <label
            key={o.value}
            className={`flex min-h-[40px] cursor-pointer items-center rounded-full px-3.5 text-[15px] ${
              checked
                ? "bg-text font-semibold text-desk"
                : o.dashed
                  ? "border border-dashed border-line-strong text-muted"
                  : "border border-line-strong text-text"
            }`}
          >
            <input type="radio" name={name} id={`${name}-${o.value}`} checked={checked} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        );
      })}
    </div>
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
    <p aria-live="polite" className="m-0 text-center font-display text-[22px] font-medium leading-snug">
      {lines[i]}
    </p>
  );
}

/**
 * Blood that builds through the night: none at the brief, a few drops in the
 * first room, heaviest at the end. Decorative, behind everything.
 */
export function Blood({ level }: { level: number }) {
  if (level <= 0) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 mx-auto max-w-[480px] opacity-80 md:max-w-[680px] lg:max-w-[1120px]">
      {level >= 1 ? (
        <svg viewBox="0 0 110 90" className="absolute -left-5 top-[58%] h-[60px] w-[74px]">
          <g fill="#a01c1c">
            <circle cx="40" cy="40" r="11" /><circle cx="52" cy="33" r="6" /><circle cx="30" cy="52" r="5" />
            <circle cx="66" cy="22" r="3" /><circle cx="20" cy="66" r="2.5" /><circle cx="58" cy="56" r="2" />
          </g>
        </svg>
      ) : null}
      {level >= 2 ? (
        <svg viewBox="0 0 160 110" className="absolute left-[46%] top-0 h-[56px] w-[82px]">
          <g fill="#a01c1c">
            <path d="M0 0h150c-4 14-14 18-22 12-3 30-5 52-9 52s-5-24-8-46c-10 8-22 6-28-2-2 18-3 34-6 34s-4-18-6-32C54 26 30 22 22 10 14 16 4 10 0 0z" />
            <circle cx="119" cy="74" r="4" /><circle cx="71" cy="62" r="3" />
          </g>
        </svg>
      ) : null}
      {level >= 3 ? (
        <svg viewBox="0 0 170 150" className="absolute -left-14 top-[76%] h-[110px] w-[126px]">
          <g fill="#a01c1c">
            <circle cx="60" cy="80" r="24" /><circle cx="82" cy="66" r="14" /><circle cx="44" cy="100" r="12" />
            <ellipse cx="108" cy="46" rx="16" ry="5" transform="rotate(-38 108 46)" />
            <ellipse cx="96" cy="104" rx="12" ry="4" transform="rotate(24 96 104)" />
            <circle cx="122" cy="116" r="4" /><circle cx="28" cy="126" r="5" /><path d="M56 100c2 18 2 34 5 34s3-16 4-34z" />
          </g>
        </svg>
      ) : null}
      {level >= 4 ? (
        <svg viewBox="0 0 220 320" className="absolute -right-20 top-[44%] h-[200px] w-[138px]">
          <g fill="#a01c1c">
            <circle cx="150" cy="70" r="38" /><circle cx="182" cy="96" r="24" /><circle cx="118" cy="92" r="20" />
            <ellipse cx="84" cy="52" rx="24" ry="7" transform="rotate(22 84 52)" />
            <circle cx="60" cy="158" r="5" /><circle cx="104" cy="20" r="4" />
            <path d="M146 120c3 60 4 150 9 150s5-90 7-150z" /><path d="M176 112c2 40 3 90 6 90s4-50 5-90z" />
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
