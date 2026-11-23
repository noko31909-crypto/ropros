import Link from "next/link";
import { clsx } from "clsx";
import { makerHref } from "@/lib/makers";

/** "@name", linked to the maker's public page when the name can have one. Works in server and client trees. */
export function MakerLink({ name, className }: { name: string; className?: string }) {
  const href = makerHref(name);
  if (!href) return <span className={className}>@{name}</span>;
  return <Link href={href} className={clsx("transition-colors hover:text-accent", className)}>@{name}</Link>;
}
