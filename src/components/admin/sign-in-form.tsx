"use client";

import { useActionState } from "react";

import { signInAdmin, type SignInState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(
    signInAdmin,
    null,
  );

  return (
    <form action={action} className="mt-8 grid max-w-md gap-3">
      <label className="grid gap-2 text-sm" htmlFor="admin-email">
        Email
        <Input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className="h-11 rounded-full px-4"
        />
      </label>
      <label className="grid gap-2 text-sm" htmlFor="admin-password">
        Password
        <Input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          minLength={8}
          className="h-11 rounded-full px-4"
        />
      </label>
      {state?.message ? (
        <p className="text-sm text-muted-foreground" role="status">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="h-11 rounded-full">
        {pending ? "Signing in" : "Sign in"}
      </Button>
    </form>
  );
}
