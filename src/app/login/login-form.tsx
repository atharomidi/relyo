"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Mail } from "lucide-react";

import {
  signIn,
  signInWithGoogle,
  signInWithMagicLink,
} from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function getActionError(result: Awaited<ReturnType<typeof signIn>> | undefined) {
  return result && "error" in result ? result.error : null;
}

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handlePasswordSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    startTransition(async () => {
      const result = await signIn(email, password);
      const actionError = getActionError(result);

      if (actionError) {
        setError(actionError);
      }
    });
  }

  function handleMagicLink() {
    setError(null);
    setNotice(null);

    startTransition(async () => {
      const result = await signInWithMagicLink(email);
      const actionError = getActionError(result);

      if (actionError) {
        setError(actionError);
        return;
      }

      setNotice("Check your email for a sign-in link.");
    });
  }

  function handleGoogleSignIn() {
    setError(null);
    setNotice(null);

    startTransition(async () => {
      const result = await signInWithGoogle();
      const actionError = getActionError(result);

      if (actionError) {
        setError(actionError);
      }
    });
  }

  return (
    <form onSubmit={handlePasswordSignIn} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>

      {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
      {notice ? <p className="text-sm font-medium text-primary">{notice}</p> : null}

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Signing in..." : "Sign in"}
      </Button>

      <Button
        type="button"
        onClick={handleMagicLink}
        variant="outline"
        className="w-full"
        disabled={isPending || !email}
      >
        <Mail className="size-4" aria-hidden="true" />
        Email me a magic link
      </Button>

      <Button
        type="button"
        variant="secondary"
        className="w-full"
        onClick={handleGoogleSignIn}
        disabled={isPending}
      >
        Continue with Google
      </Button>
    </form>
  );
}
