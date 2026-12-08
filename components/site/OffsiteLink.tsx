import type { ReactNode } from "react";

/**
 * A link that on greedyadventures.com goes to another page (sign in, blog, a destination). Only the
 * homepage is copied here, so it keeps the look but has no href: not clickable, not focusable, and
 * it never sends a visitor to the real site.
 */
export function OffsiteLink({ className, children }: { className?: string; children: ReactNode }) {
  return <a className={className}>{children}</a>;
}
