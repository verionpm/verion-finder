import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { PageContainer } from "@/components/layout/page-container";
import { legalNav, mainNav } from "@/lib/navigation";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <PageContainer className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4 sm:col-span-2 lg:col-span-1">
          <Logo />
          <p className="max-w-xs text-sm leading-6 text-muted-foreground">
            A product discovery and warehouse QC finder. Marketplace search,
            photos, and shopping agents are not connected yet.
          </p>
          <p className="text-sm text-muted-foreground">© 2026 Verion Finder</p>
        </div>

        <nav aria-label="Footer" className="space-y-3">
          <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Explore
          </p>
          <ul className="space-y-2">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-sm text-foreground transition-colors duration-200 hover:text-muted-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Legal" className="space-y-3">
          <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Legal
          </p>
          <ul className="space-y-2">
            {legalNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-sm text-foreground transition-colors duration-200 hover:text-muted-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-3">
          <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Affiliate disclosure
          </p>
          <p className="text-sm leading-6 text-muted-foreground">
            Placeholder notice: shopping-agent links are not connected, and
            this version does not earn commission.
          </p>
        </div>
      </PageContainer>
    </footer>
  );
}
