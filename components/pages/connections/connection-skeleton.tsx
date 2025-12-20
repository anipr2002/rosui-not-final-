import { Skeleton } from "@/components/ui/skeleton";

export function ConnectionSkeleton() {
  return (
    <div className="flex flex-col items-center w-full px-4 py-6">
      <div className="w-full max-w-4xl space-y-4">
        <div className="bg-[#f9f9fb] rounded-xl p-1 shadow-inner">
          <div className="px-6 py-4">
            <Skeleton className="h-5 w-32 mb-2" />
            <Skeleton className="h-4 w-full max-w-[490px]" />
          </div>
          <div className="bg-background rounded-lg border shadow-sm divide-y divide-border">
            {/* Transport */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <Skeleton className="h-4 w-20 mb-2" />
                <Skeleton className="h-3 w-full max-w-[490px]" />
              </div>
              <div className="flex grow justify-end">
                <Skeleton className="h-8 w-[260px]" />
              </div>
            </div>

            {/* WebSocket URL */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <Skeleton className="h-4 w-28 mb-2" />
                <Skeleton className="h-3 w-48" />
              </div>
              <div className="flex grow justify-end">
                <Skeleton className="h-8 w-[260px]" />
              </div>
            </div>

            {/* Status */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <Skeleton className="h-4 w-16 mb-2" />
                <Skeleton className="h-3 w-32" />
              </div>
              <div className="flex grow justify-end">
                <Skeleton className="h-9 w-[260px]" />
              </div>
            </div>

            {/* Auto-reconnect */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <Skeleton className="h-4 w-28 mb-2" />
                <Skeleton className="h-3 w-full max-w-[490px]" />
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px] flex items-center justify-end gap-3">
                  <Skeleton className="h-4 w-8" />
                  <Skeleton className="h-6 w-11 rounded-full" />
                </div>
              </div>
            </div>

            {/* Metrics */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <Skeleton className="h-4 w-16 mb-2" />
                <Skeleton className="h-3 w-full max-w-[490px]" />
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px] space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <Skeleton className="h-4 w-64" />
      </div>
    </div>
  );
}

