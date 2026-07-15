import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectLoading() {
  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-30 border-b border-white/[0.06] bg-background/70 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </div>
      <main className="container space-y-6 py-8">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-56 rounded-2xl" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-xl lg:col-span-2" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </main>
    </div>
  );
}
