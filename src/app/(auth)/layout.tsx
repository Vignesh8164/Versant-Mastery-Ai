import Link from "next/link";
import { redirect } from "next/navigation";
import { Mic } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-background to-accent/30 p-4">
      <Link href="/" className="mb-8 flex items-center gap-2 text-xl font-bold">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Mic className="h-5 w-5" />
        </span>
        Versant <span className="text-gradient">Mastery AI</span>
      </Link>
      {children}
    </div>
  );
}
