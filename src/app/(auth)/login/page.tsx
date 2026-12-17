import Link from "next/link";
import LoginForm from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="scroll-stage flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#8c6742]/35 bg-gradient-to-b from-[#f8eed6] to-[#efe0bd] p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <p className="diary-kicker">A shared keepsake</p>
          <h1 className="diary-display mt-1 text-4xl italic text-[#3d2f1f]">Chitthiya</h1>
          <div
            className="mx-auto my-3 h-px w-20"
            style={{ background: "linear-gradient(90deg, transparent, #8c6742, transparent)" }}
          />
          <p className="text-xs text-[#7a6045]">Sign in to open your shared journal</p>
        </div>

        <LoginForm />

        <div className="mt-6 text-center text-xs text-[#7a6045]">
          Don&apos;t have a journal yet?{" "}
          <Link href="/register" className="font-semibold text-[#3d2f1f] underline-offset-4 hover:underline">
            Create one
          </Link>
        </div>
      </div>
    </main>
  );
}
