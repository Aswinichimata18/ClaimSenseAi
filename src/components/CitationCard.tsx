export type Citation = {
  id: string;
  manual: string;
  section: string;
  page: number;
  heading: string;
  excerpt: string;
};

export const CitationCard = ({ c, index }: { c: Citation; index: number }) => {
  return (
    <article className="group bg-card border border-border p-3 rounded shadow-sm hover:border-muted-foreground transition-colors">
      <div className="flex justify-between items-start mb-2 gap-2">
        <span className="text-[0.65rem] font-mono-archive text-muted-foreground bg-secondary px-1.5 py-0.5 rounded-sm">
          [#{index + 1}] {c.section}
        </span>
        <span className="text-[0.6rem] text-muted-foreground font-mono-archive shrink-0">
          Pg. {c.page}
        </span>
      </div>
      <h3 className="font-serif-display text-sm text-foreground leading-tight mb-1">
        {c.heading}
      </h3>
      <p className="text-[0.65rem] uppercase tracking-wider text-muted-foreground font-mono-archive mb-2">
        {c.manual}
      </p>
      <p className="text-xs text-muted-foreground leading-relaxed border-t border-subtle pt-2 line-clamp-4">
        “{c.excerpt}”
      </p>
    </article>
  );
};
