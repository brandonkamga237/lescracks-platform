import type { ReactNode } from 'react';

interface AuthCardProps {
  title: string;
  lead: string;
  children: ReactNode;
}

/** What every airlock screen opens with: a short title, then its form or its answer. A phone needs no frame around it. */
export default function AuthCard({ title, lead, children }: AuthCardProps) {
  return (
    <section
      aria-labelledby="auth-title"
      className="w-full sm:rounded-card sm:bg-card sm:p-8"
    >
      <div>
        <h1 id="auth-title" className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-t3">{lead}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
