import { BottomNav } from "@/components/bottom-nav";
import { SideNav } from "@/components/side-nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[auto_1fr]">
      <div className="hidden lg:block">
        <SideNav />
      </div>

      <main className="min-h-screen w-full px-5 pb-28 pt-6 lg:px-8 lg:pb-8 lg:pt-8 xl:px-10">
        <div className="w-full">{children}</div>
      </main>

      <BottomNav />
    </div>
  );
}
