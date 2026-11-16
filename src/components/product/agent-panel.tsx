import { Button } from "@/components/ui/button";
import type { ApprovedAgentLink } from "@/lib/product-record";

const agents = [
  { slug: "kakobuy", name: "KakoBuy" },
  { slug: "litbuy", name: "LitBuy" },
  { slug: "boonbuy", name: "BoonBuy" },
] as const;

export function AgentPanel({ links }: { links: ApprovedAgentLink[] }) {
  return (
    <section aria-labelledby="agents-heading" className="mt-8">
      <h2 id="agents-heading" className="text-sm font-medium tracking-tight">
        Shopping agents
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Only an approved link can be opened. Unapproved agents stay
        unavailable and are not affiliate links.
      </p>
      <div className="mt-4 grid gap-2">
        {agents.map((agent) => {
          const link = links.find((item) => item.agentSlug === agent.slug);
          if (!link) {
            return (
              <Button
                key={agent.slug}
                type="button"
                variant="outline"
                disabled
                className="h-12 justify-between rounded-full px-4"
              >
                <span>{agent.name}</span>
                <span className="text-[11px] tracking-[0.14em] uppercase">
                  Unavailable
                </span>
              </Button>
            );
          }

          return (
            <a
              key={agent.slug}
              href={link.destinationUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 items-center justify-between rounded-full border border-border px-4 text-sm"
            >
              <span>{agent.name}</span>
              <span className="text-[11px] tracking-[0.14em] uppercase">
                Approved
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}
