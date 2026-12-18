import { Info } from "lucide-react";
import { Container } from "@/components/ui/container";

export function PageHeader({ title, lead, note }: { title: string; lead: string; note: string }) {
  return (
    <header className="relative overflow-hidden border-b border-line">
      <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <Container className="relative py-10 sm:py-16">
        <h1 className="max-w-3xl text-[2.2rem] font-semibold leading-tight tracking-tight text-fg sm:text-6xl">
          <span className="font-headline font-normal text-brand-gradient">{title}</span>
        </h1>
        <p className="mt-4 max-w-2xl text-base text-fg-muted sm:text-lg">{lead}</p>
        <p className="mt-6 flex max-w-2xl items-start gap-2 text-sm text-fg-subtle"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{note}</p>
      </Container>
    </header>
  );
}
