import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import SessionBootstrap from "@/components/auth/SessionBootstrap";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <>
      <SessionBootstrap seat={session.seat} />
      {children}
    </>
  );
}
