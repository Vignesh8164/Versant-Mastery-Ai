import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const stats = await prisma.userStats.findUnique({ where: { userId: user.id }, select: { currentStreak: true } });

  return (
    <AppShell user={user} streak={stats?.currentStreak ?? 0}>
      {children}
    </AppShell>
  );
}
