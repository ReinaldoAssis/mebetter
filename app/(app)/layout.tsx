import { BottomNav } from "@/components/bottom-nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="mx-auto min-h-screen max-w-lg px-5 pb-28 pt-6">
        {children}
      </main>
      <BottomNav />
    </>
  );
}
