import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/utils";

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "glass rounded-2xl shadow-xl shadow-black/5 dark:shadow-black/30",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "outline";
  size?: "sm" | "md";
}) {
  const variants = {
    primary:
      "bg-gradient-to-r from-brand-500 to-accent-500 text-white hover:opacity-90 shadow-lg shadow-brand-500/25",
    secondary:
      "bg-black/5 dark:bg-white/10 text-inherit hover:bg-black/10 dark:hover:bg-white/15",
    ghost: "hover:bg-black/5 dark:hover:bg-white/10 text-inherit",
    outline:
      "border border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10",
  };
  const sizes = { sm: "text-xs px-2.5 py-1.5", md: "text-sm px-4 py-2.5" };
  return (
    <button
      className={cn(
        "rounded-xl font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  children,
  tone = "brand",
}: {
  className?: string;
  children: ReactNode;
  tone?: "brand" | "green" | "amber" | "red" | "neutral";
}) {
  const tones = {
    brand: "bg-brand-500/10 text-brand-600 dark:text-brand-300 border-brand-500/20",
    green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    red: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    neutral: "bg-black/5 dark:bg-white/10 text-inherit border-black/10 dark:border-white/10",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  icon,
  sub,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  sub?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-black/50 dark:text-white/40">
          {label}
        </p>
        {icon}
      </div>
      <p className="mt-2 text-2xl font-semibold text-black/90 dark:text-white">{value}</p>
      {sub && <p className="mt-1 text-xs text-black/40 dark:text-white/40">{sub}</p>}
    </Card>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "size-4 animate-spin rounded-full border-2 border-current border-t-transparent",
        className
      )}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-black/5 dark:bg-white/10",
        className
      )}
    />
  );
}
