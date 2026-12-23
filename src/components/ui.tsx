import type { ButtonHTMLAttributes, ReactNode } from "react";
import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import { STATUS_LABEL } from "../lib/csvExporter";
import type { Status } from "../types/identifier";

type Variant = "primary" | "outline" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-60",
  outline: "border border-line bg-surface text-ink hover:border-control disabled:opacity-50",
  ghost: "text-muted hover:bg-tint hover:text-ink disabled:opacity-50",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: ReactNode;
}

export function Button({ variant = "outline", icon, className = "", children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors duration-150 sm:min-h-10 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

export function IconButton({ label, className = "", children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-tint hover:text-ink lg:size-8 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

const BADGE: Record<Status, { style: string; Icon: typeof CircleCheck }> = {
  valid: { style: "bg-ok-bg text-ok", Icon: CircleCheck },
  review: { style: "bg-warn-bg text-warn", Icon: CircleAlert },
  invalid: { style: "bg-bad-bg text-bad", Icon: CircleX },
};

export function StatusBadge({ status }: { status: Status }) {
  const { style, Icon } = BADGE[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[13px] leading-5 font-medium whitespace-nowrap ${style}`}>
      <Icon size={14} aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}
