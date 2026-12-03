import { Citation, CitationCard } from "./CitationCard";

export type ChatTurn = {
  id: string;
  query: string;
  answer?: string;
  citations?: Citation[];
  followups?: string[];
  loading?: boolean;
  error?: string;
};

// Render answer with [#n] citation refs as small superscript badges
function renderAnswer(answer: string) {
  const parts = answer.split(/(\[#\d+\])/g);
  return parts.map((p, i) => {
    const m = p.match(/^\[#(\d+)\]$/);
    if (m) {
      return (
        <sup
          key={i}
          className="ml-0.5 inline-flex items-center justify-center text-[0.6rem] font-mono-archive text-accent bg-accent/10 border border-accent/20 px-1 py-0.5 rounded-sm align-super"
        >
          {m[1]}
        </sup>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

export const ConversationTurn = ({ turn }: { turn: ChatTurn }) => {
  return (
    <div className="flex flex-col gap-8">
      {/* User Query */}
      <div className="max-w-[48rem] mx-auto w-full">
        <div className="flex items-baseline gap-4">
          <div className="w-6 text-right text-muted-foreground font-serif-display italic text-lg shrink-0">
            Q.
          </div>
          <h2 className="text-xl font-serif-display text-foreground leading-snug text-balance">
            {turn.query}
          </h2>
        </div>
      </div>

      {/* Response Block */}
      <div className="max-w-[64rem] mx-auto w-full bg-background border border-border p-6 rounded-md shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
        {turn.loading ? (
          <div className="flex items-center gap-3 text-muted-foreground">
            <div className="size-2 bg-accent rounded-full animate-pulse" />
            <span className="text-xs uppercase tracking-wider font-semibold text-accent">
              Retrieving from indexed manuals…
            </span>
          </div>
        ) : turn.error ? (
          <div className="text-sm text-destructive font-medium">{turn.error}</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Synthesis */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              <div className="flex items-center gap-2 mb-1">
                <div className="size-2 bg-accent rounded-full" />
                <span className="text-xs uppercase tracking-wider text-accent font-semibold">
                  Grounded Synthesis
                </span>
              </div>
              <div className="text-[0.95rem] text-foreground leading-relaxed whitespace-pre-wrap">
                {turn.answer ? renderAnswer(turn.answer) : null}
              </div>
            </div>

            {/* Citations */}
            <div className="lg:col-span-4 flex flex-col gap-3 lg:border-l lg:border-border lg:pl-8">
              <div className="text-[0.65rem] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
                Sourced Material ({turn.citations?.length ?? 0})
              </div>
              {turn.citations?.length ? (
                turn.citations.map((c, i) => <CitationCard key={c.id} c={c} index={i} />)
              ) : (
                <p className="text-xs text-muted-foreground italic font-serif-display">
                  No matching passages were retrieved.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
