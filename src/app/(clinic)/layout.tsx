import { redirect } from "next/navigation";
import { and, count, eq, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { herbs } from "@/db/schema";
import { isAuthenticated } from "@/lib/server-auth";
import ClinicShell from "@/components/ClinicShell";

export const dynamic = "force-dynamic";

export default async function AuthenticatedClinicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await isAuthenticated();
  if (!auth.authenticated) {
    redirect("/login");
  }

  const db = getDb();
  const lowStockRow = db
    .select({ n: count() })
    .from(herbs)
    .where(and(eq(herbs.isActive, true), lte(herbs.stockFen, herbs.lowStockFen)))
    .get();

  return (
    <ClinicShell
      clinicNameZh={auth.settings.clinicNameZh}
      practitionerName={auth.settings.practitionerName}
      cmpRegNo={auth.settings.cmpRegNo}
      idleLockMinutes={auth.settings.idleLockMinutes}
      initialLowStockCount={lowStockRow?.n ?? 0}
    >
      {children}
    </ClinicShell>
  );
}
