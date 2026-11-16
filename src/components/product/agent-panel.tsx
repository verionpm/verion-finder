import { Button } from "@/components/ui/button";

const agents = ["KakoBuy", "LitBuy", "BoonBuy"] as const;

export function AgentPanel() {
  return (
    <section aria-labelledby="agents-heading" className="mt-8">
      <h2 id="agents-heading" className="text-sm font-medium tracking-tight">
        Shopping agents
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Demo only. These buttons are unavailable and do not open an agent or
        an affiliate link.
      </p>
      <div className="mt-4 grid gap-2">
        {agents.map((agent) => (
          <Button
            key={agent}
            type="button"
            variant="outline"
            disabled
            className="h-12 justify-between rounded-full px-4"
          >
            <span>{agent}</span>
            <span className="text-[11px] tracking-[0.14em] uppercase">
              Unavailable
            </span>
          </Button>
        ))}
      </div>
    </section>
  );
}
