import type { ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes } from "react";

/**
 * Small accessible primitives in the shadcn/ui style (Tailwind + brand
 * tokens). Kept local and dependency-free. Shapes follow buildemics.com:
 * pill buttons, soft rounded cards.
 */

export function cn(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
const variants: Record<Variant, string> = {
  primary: "bg-spark text-white hover:bg-deep disabled:bg-spark/50",
  secondary: "border border-spark/40 bg-white text-spark hover:border-spark hover:bg-lavender",
  ghost: "text-ink hover:bg-lavender",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
};

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

const field =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base text-ink placeholder:text-muted focus:border-spark focus:outline-none focus:ring-4 focus:ring-spark/10";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("min-h-11", field, className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(field, className)} {...props} />;
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-3xl border border-line/70 bg-white p-5 shadow-card sm:p-6", className)}>{children}</div>
  );
}

export function Chip({ children, active = false }: { children: React.ReactNode; active?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-0.5 text-sm",
        active ? "border-spark bg-spark text-white" : "border-line bg-lavender text-ink",
      )}
    >
      {children}
    </span>
  );
}

export function ErrorText({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-sm text-red-700">
      {children}
    </p>
  );
}
