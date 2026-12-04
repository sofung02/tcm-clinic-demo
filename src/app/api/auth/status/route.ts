import { NextResponse } from "next/server";
import {
  isAuthenticated,
  sanitizeSettingsForClient,
} from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await isAuthenticated();
  return NextResponse.json({
    isSetupComplete: state.isSetupComplete,
    authenticated: state.authenticated,
    settings: sanitizeSettingsForClient(state.settings),
  });
}
