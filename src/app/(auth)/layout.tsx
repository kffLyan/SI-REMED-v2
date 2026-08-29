import { PageTransition } from "@/components/layout/page-transition";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-cream">
      <div className="w-full max-w-sm">
        <PageTransition>
          {children}
        </PageTransition>
      </div>
    </div>
  );
}