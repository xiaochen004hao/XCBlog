import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}

export function PageHeader({ eyebrow, title, children }: PageHeaderProps) {
  return (
    <header className="mb-14 pt-8 sm:pt-16">
      <Reveal>
        <p className="mb-4 flex items-center gap-3 text-xs uppercase tracking-[0.25em] text-accent">
          <span className="h-px w-8 bg-accent" />
          {eyebrow}
        </p>
      </Reveal>
      <Reveal index={1}>
        <h1 className="text-4xl font-bold tracking-tight text-ink sm:text-5xl">{title}</h1>
      </Reveal>
      {children && (
        <Reveal index={2} className="mt-5 max-w-xl text-sm leading-7 text-muted">
          {children}
        </Reveal>
      )}
    </header>
  );
}
