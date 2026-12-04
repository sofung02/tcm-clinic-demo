import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const auth = await isAuthenticated();
  if (!auth.authenticated) {
    redirect("/login");
  }
  redirect("/patients");
}
