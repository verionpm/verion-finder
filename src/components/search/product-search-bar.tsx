"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isProductLinkAttempt } from "@/lib/marketplace/parse-link";

const idleNotice =
  "Keyword search filters published products. A marketplace URL starts an import. Image upload is not connected.";

export function ProductSearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState(idleNotice);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();

    if (!trimmed) {
      setNotice("Enter a keyword to search published products.");
      return;
    }

    if (isProductLinkAttempt(trimmed)) {
      router.push(`/import?url=${encodeURIComponent(trimmed)}`);
      return;
    }

    router.push(`/discover?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <div className="w-full max-w-3xl">
      <form onSubmit={onSubmit} role="search">
        <label htmlFor="product-search" className="sr-only">
          Search products
        </label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex h-14 min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-background pr-1.5 pl-4 transition-colors duration-200 focus-within:border-foreground">
            <Search
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="product-search"
              name="q"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (notice !== idleNotice) {
                  setNotice(idleNotice);
                }
              }}
              placeholder="Search in English or paste a product URL"
              autoComplete="off"
              className="h-11 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0 md:text-base"
            />
            <Button type="submit" className="h-11 rounded-full px-5">
              Search
            </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-14 rounded-full px-5"
            onClick={() =>
              setNotice(
                "Image upload is not connected yet. No photo was selected.",
              )
            }
          >
            <ImagePlus />
            Upload image
          </Button>
        </div>
      </form>
      <p className="mt-3 text-sm text-muted-foreground" role="status">
        {notice}
      </p>
    </div>
  );
}
