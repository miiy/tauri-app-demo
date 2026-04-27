import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PageLayoutProps = {
  children: ReactNode;
  className?: string;
};

function PageLayout({ children, className }: PageLayoutProps) {
  return (
    <main
      className={cn(
        "flex h-full min-h-0 w-full flex-1 flex-col gap-4 overflow-auto px-3 py-3 sm:px-4 sm:py-4 lg:px-6 lg:py-6",
        className,
      )}
    >
      {children}
    </main>
  );
}

export { PageLayout };
