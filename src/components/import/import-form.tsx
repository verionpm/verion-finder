"use client";

import { useActionState } from "react";

import { submitProductImport } from "@/app/import/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ImportForm({
  defaultUrl = "",
  initialMessage = null,
}: {
  defaultUrl?: string;
  initialMessage?: { title: string; body: string } | null;
}) {
  const [message, action, pending] = useActionState(submitProductImport, initialMessage);

  return (
    <form action={action} className="mt-8 grid gap-4">
      <label className="grid gap-2 text-sm" htmlFor="import-url">
        Marketplace URL
        <Input
          id="import-url"
          name="url"
          type="url"
          required
          defaultValue={defaultUrl}
          placeholder="Paste an HTTPS Weidian, Taobao, or 1688 product link"
          className="h-14 rounded-full px-4"
        />
      </label>
      <Button type="submit" disabled={pending} className="h-12 w-fit rounded-full px-6">
        {pending ? "Checking" : "Import product"}
      </Button>
      {message ? (
        <div role="status">
          <h2 className="text-2xl font-semibold tracking-tight">{message.title}</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{message.body}</p>
        </div>
      ) : null}
    </form>
  );
}
