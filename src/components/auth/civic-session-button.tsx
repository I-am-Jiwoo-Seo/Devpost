"use client";

import { useUser } from "@civic/auth/react";
import { LoaderCircle, LogIn, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";

export function CivicSessionButton() {
  const { user, isLoading, signIn, signOut } = useUser();

  if (isLoading) {
    return (
      <Button
        type="button"
        variant="outline"
        disabled
        className="rounded-xl border-slate-200 bg-white/70 px-3"
      >
        <LoaderCircle className="size-4 animate-spin" />
        Authenticating
      </Button>
    );
  }

  if (!user) {
    return (
      <Button
        type="button"
        variant="outline"
        onClick={() => signIn()}
        className="rounded-xl border-slate-200 bg-white/70 px-3"
      >
        <LogIn className="size-4" />
        Sign in with Civic
      </Button>
    );
  }

  const label = user.name?.trim() || user.email?.trim() || "Signed in";

  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => signOut()}
      className="rounded-xl border-slate-200 bg-white/70 px-3"
    >
      <LogOut className="size-4" />
      {label}
    </Button>
  );
}
