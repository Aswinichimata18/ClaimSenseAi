import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArchiveSidebar } from "@/components/ArchiveSidebar";
import { ConversationTurn, ChatTurn } from "@/components/ConversationTurn";
import { MANUALS } from "@/data/manuals";

const STARTER_PROMPTS = [
  "Is depreciation applied to roof replacement under HO-3, and what is the maximum roof age?",
  "What documentation is required to file a stolen-vehicle comprehensive claim?",
  "When does business income coverage apply during an off-premises power failure?",
  "What is the deadline to file a First Report of Injury for workers' comp?",
];

const Index = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [activeManual, setActiveManual] = useState(MANUALS[0].id);
  const [submitting, setSubmitting] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (!s) navigate("/auth", { replace: true });
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
      if (!data.session) navigate("/auth", { replace: true });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" });
  }, [turns]);

  const activeManualTitle =
    MANUALS.find((m) => m.id === activeManual)?.title ?? "All Repositories";

  const submitQuery = async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed || submitting) return;
    setInput("");
    setSubmitting(true);

    const id = crypto.randomUUID();
    setTurns((prev) => [...prev, { id, query: trimmed, loading: true }]);

    try {
      const { data, error } = await supabase.functions.invoke("retrieve", {
        body: { query: trimmed },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setTurns((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                loading: false,
                answer: data.answer ?? "",
                citations: data.citations ?? [],
                followups: data.followups ?? [],
              }
            : t,
        ),
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Retrieval failed.";
      setTurns((prev) =>
        prev.map((t) => (t.id === id ? { ...t, loading: false, error: msg } : t)),
      );
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const recents = turns
    .filter((t) => !t.loading && !t.error)
    .slice(-4)
    .reverse()
    .map((t, i) => ({
      query: t.query,
      citations: t.citations?.length ?? 0,
      ts: i === 0 ? "Just now" : `${i * 2 + 1}m ago`,
    }));

  const lastTurn = turns[turns.length - 1];
  const followups = lastTurn?.followups ?? [];

  if (!authReady || !session) {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <div className="flex h-screen w-full bg-background text-foreground">
      <ArchiveSidebar
        activeManualId={activeManual}
        onSelect={setActiveManual}
        recents={recents}
        userEmail={session.user.email ?? "You"}
        onSignOut={async () => {
          await supabase.auth.signOut();
        }}
      />

      <main className="flex-1 flex flex-col h-full bg-card relative min-w-0">
        {/* Header */}
        <header className="h-14 px-8 border-b border-border flex items-center justify-between bg-card/80 backdrop-blur-sm sticky top-0 z-10 shrink-0">
          <div className="text-sm text-muted-foreground font-medium">
            Active Context:{" "}
            <span className="text-foreground">{activeManualTitle}</span>
          </div>
          <div className="text-[0.65rem] text-muted-foreground border border-border px-2 py-1 rounded-sm font-mono-archive uppercase tracking-wider">
            Strict Retrieval Mode
          </div>
        </header>

        {/* Feed */}
        <div ref={feedRef} className="flex-1 overflow-y-auto px-8 pt-10 pb-48 space-y-14">
          {turns.length === 0 ? (
            <div className="max-w-[48rem] mx-auto w-full">
              <div className="text-[0.65rem] uppercase tracking-wider text-accent font-semibold mb-3 font-mono-archive">
                ClaimSense AI · Personal Workspace
              </div>
              <h1 className="font-serif-display text-4xl text-foreground leading-tight text-balance mb-4">
                Ask a grounded question against your indexed claim manuals.
              </h1>
              <p className="text-muted-foreground leading-relaxed mb-10 max-w-[40rem]">
                Use this workspace to review eligibility conditions and documentation
                requirements. Every answer is synthesised strictly from cited
                manual passages — no fabrication, no guesswork.
              </p>

              <div className="text-[0.65rem] uppercase tracking-wider text-muted-foreground font-semibold mb-3">
                Suggested Inquiries
              </div>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {STARTER_PROMPTS.map((p) => (
                  <li key={p}>
                    <button
                      onClick={() => submitQuery(p)}
                      className="w-full text-left text-sm border border-border bg-background hover:border-accent hover:bg-secondary/60 transition-colors p-4 rounded-md font-serif-display leading-snug text-foreground"
                    >
                      {p}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            turns.map((t) => <ConversationTurn key={t.id} turn={t} />)
          )}
        </div>

        {/* Input */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-card via-card to-transparent pt-12 pb-6 px-8">
          <div className="max-w-[48rem] mx-auto">
            {followups.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3 items-center">
                <span className="text-[0.65rem] uppercase tracking-wider text-muted-foreground font-semibold py-1 pr-1">
                  Follow up:
                </span>
                {followups.map((f, i) => (
                  <button
                    key={i}
                    onClick={() => submitQuery(f)}
                    className="text-xs bg-background border border-border px-3 py-1.5 rounded-full text-foreground hover:bg-secondary transition-colors"
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuery(input);
              }}
              className="bg-background border border-border p-1.5 rounded-lg flex items-end shadow-sm focus-within:border-muted-foreground focus-within:shadow-[0_0_0_1px_hsl(var(--foreground)/0.1)] transition-all"
            >
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submitQuery(input);
                  }
                }}
                rows={1}
                placeholder="Ask your claim question…"
                className="flex-1 p-3 bg-transparent text-sm text-foreground placeholder:text-muted-foreground placeholder:italic placeholder:font-serif-display outline-none resize-none max-h-32"
              />
              <button
                type="submit"
                disabled={submitting || !input.trim()}
                className="bg-foreground text-background h-8 px-4 rounded text-xs font-medium tracking-wide hover:bg-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed mb-1.5 mr-1.5"
              >
                {submitting ? "Searching…" : "Retrieve"}
              </button>
            </form>
            <p className="text-center mt-3 text-[0.65rem] text-muted-foreground">
              This workspace retrieves exact manual clauses. Always verify against specific state endorsements.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
