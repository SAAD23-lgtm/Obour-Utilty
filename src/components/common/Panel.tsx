import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Generic glass panel used by every dashboard section. */
export function Panel({ title, icon: Icon, children, className = "" }: { title: string; icon: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-title"><Icon size={15} /><h3>{title}</h3></div>
      {children}
    </section>
  );
}
