/**
 * Small labeled badge encoding a semantic state (good / warning / critical / neutral).
 * Color communicates state at a glance; text always says the same thing in words too.
 */
export default function StatusPill({ tone = "neutral", children }) {
  return <span className={`status-pill status-pill--${tone}`}>{children}</span>;
}
