"use client";

import { clsx } from "clsx";
import { type ReactNode } from "react";

/* ── EventIcon ────────────────────────────────────── */

interface EventIconProps {
  icon: string;
  iconUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const iconSizes = { sm: "text-base w-6 h-6", md: "text-lg w-8 h-8", lg: "text-xl w-10 h-10" };
const imgSizes = { sm: 18, md: 24, lg: 32 };

export function EventIcon({ icon, iconUrl, size = "md", className }: EventIconProps) {
  if (iconUrl) {
    return (
      <img
        src={iconUrl}
        alt=""
        width={imgSizes[size]}
        height={imgSizes[size]}
        className={clsx("rounded object-cover", iconSizes[size], className)}
        referrerPolicy="no-referrer"
      />
    );
  }
  return <span className={clsx(iconSizes[size], "flex-shrink-0 text-center leading-none flex items-center justify-center", className)}>{icon}</span>;
}

/* ── Label ────────────────────────────────────────── */

interface LabelProps {
  children: ReactNode;
  className?: string;
  size?: "xs" | "sm";
}

export function Label({ children, className, size = "xs" }: LabelProps) {
  return (
    <span
      className={clsx(
        "font-mono uppercase tracking-widest text-mb-text-muted",
        size === "xs" ? "text-[10px]" : "text-[11px]",
        className
      )}
    >
      {children}
    </span>
  );
}

/* ── Tag ──────────────────────────────────────────── */

interface TagProps {
  children: ReactNode;
  variant?: "accent" | "green" | "red" | "blue" | "purple" | "muted" | "faint";
  className?: string;
}

const tagColors: Record<string, string> = {
  accent:
    "bg-mb-accent/[0.13] border-mb-accent/[0.27] text-mb-accent",
  green:
    "bg-mb-green/[0.13] border-mb-green/[0.27] text-mb-green",
  red: "bg-mb-red/[0.13] border-mb-red/[0.27] text-mb-red",
  blue: "bg-mb-blue/[0.13] border-mb-blue/[0.27] text-mb-blue",
  purple:
    "bg-mb-purple/[0.13] border-mb-purple/[0.27] text-mb-purple",
  muted:
    "bg-mb-text-muted/[0.13] border-mb-text-muted/[0.27] text-mb-text-muted",
  faint:
    "bg-mb-text-faint/[0.13] border-mb-text-faint/[0.27] text-mb-text-faint",
};

export function Tag({ children, variant = "accent", className }: TagProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] tracking-wide",
        tagColors[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

/* ── Card ─────────────────────────────────────────── */

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  dashed?: boolean;
}

export function Card({ children, className, onClick, dashed }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={clsx(
        "rounded-xl border bg-mb-surface p-[18px_20px] transition-colors",
        dashed ? "border-dashed border-mb-border" : "border-mb-border",
        onClick && "cursor-pointer hover:border-mb-accent/[0.33]",
        className
      )}
    >
      {children}
    </div>
  );
}

/* ── Skeleton ─────────────────────────────────────── */

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return <div className={clsx("mb-skeleton rounded-md", className)} aria-hidden="true" />;
}

/* ── Pill ─────────────────────────────────────────── */

interface PillProps {
  label: string;
  active?: boolean;
  onClick?: () => void;
}

export function Pill({ label, active, onClick }: PillProps) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "rounded-full border px-3.5 py-1 font-mono text-xs tracking-wide transition-all",
        active
          ? "border-mb-accent bg-mb-accent text-mb-bg"
          : "border-mb-border bg-transparent text-mb-text-muted hover:border-mb-text-muted"
      )}
    >
      {label}
    </button>
  );
}

/* ── Page header ──────────────────────────────────── */

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="font-serif text-xl font-bold text-mb-text">{title}</h1>
        {subtitle && <Label>{subtitle}</Label>}
      </div>
      {action}
    </div>
  );
}

/* ── Back button ──────────────────────────────────── */

interface BackButtonProps {
  href?: string;
  onClick?: () => void;
}

export function BackButton({ onClick }: BackButtonProps) {
  return (
    <button
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-lg text-mb-text-muted transition-colors hover:bg-mb-surface-hover hover:text-mb-text"
    >
      ←
    </button>
  );
}

/* ── Primary button ───────────────────────────────── */

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "outline";
  className?: string;
  type?: "button" | "submit";
  size?: "sm" | "md";
  disabled?: boolean;
}

export function Button({
  children,
  onClick,
  variant = "primary",
  className,
  type = "button",
  size = "md",
  disabled,
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "cursor-pointer font-serif font-bold tracking-wide transition-all",
        size === "md"
          ? "rounded-[10px] px-4 py-3.5 text-sm"
          : "rounded-lg px-3.5 py-2 text-xs",
        variant === "primary"
          ? "border-none bg-mb-accent text-mb-bg hover:brightness-110"
          : "border border-mb-accent bg-transparent text-mb-accent hover:bg-mb-accent/[0.1]",
        disabled && "pointer-events-none opacity-50",
        className
      )}
    >
      {children}
    </button>
  );
}

/* ── TextInput ────────────────────────────────────── */

interface TextInputProps {
  placeholder?: string;
  className?: string;
  large?: boolean;
  value?: string;
  onChange?: (val: string) => void;
  type?: string;
  disabled?: boolean;
}

export function TextInput({
  placeholder,
  className,
  large,
  value,
  onChange,
  type = "text",
  disabled,
}: TextInputProps) {
  return (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange?.(e.target.value)}
      className={clsx(
        "w-full rounded-lg border border-mb-border bg-mb-surface-hover text-mb-text outline-none transition-colors focus:border-mb-accent/50",
        large
          ? "px-3.5 py-3 font-serif text-[15px]"
          : "px-3.5 py-2.5 font-mono text-sm",
        disabled && "opacity-50",
        className
      )}
    />
  );
}
