import { NextResponse } from "next/server";

import { getOptionalCivicWorkflowUser } from "@/lib/auth/get-current-user";
import { getProviderReadiness } from "@/lib/providers/readiness";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getOptionalCivicWorkflowUser();
    const readiness = await getProviderReadiness({ user });

    return NextResponse.json(readiness);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load provider readiness.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
