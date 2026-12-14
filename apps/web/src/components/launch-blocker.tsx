import Link from "next/link";
import { BILLING_HREF, isPlanBlocker } from "@/lib/campaign";

/**
 * One reason Launch is refused. The plan's reason carries the button that
 * removes it, because "choose a plan" with nowhere to choose one is a dead
 * end (audit 14 Dec 2026).
 */
export function LaunchBlocker({ text }: { text: string }) {
  if (!isPlanBlocker(text)) return <>{text}</>;
  return (
    <>
      {text}{" "}
      <Link className="btn small" href={BILLING_HREF}>
        Choose a plan
      </Link>
    </>
  );
}
