/**
 * Button label that rolls up on hover, as on greedyadventures.com (`.roll` / `.roll-text`):
 * the label slides up and a copy (the ::after, from data-label) slides in from below.
 */
export function RollText({ children }: { children: string }) {
  return (
    <span className="roll" data-label={children}>
      <span className="roll-text">{children}</span>
    </span>
  );
}
