import Link from "next/link";
import { Compass, ArrowRight } from "lucide-react";
import { GridPattern } from "@/components/ui/grid-pattern";

export default function NotFound() {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-gradient-to-tr from-slate-100 via-zinc-200 to-indigo-100 dark:from-zinc-950 dark:via-slate-900 dark:to-zinc-950 select-none p-4">
      <GridPattern className="pointer-events-none opacity-30" />
      
      <div className="w-full max-w-sm rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md p-8 shadow-2xl text-center space-y-6 animate-in fade-in duration-300 relative z-10">
        <div className="flex justify-center">
          <div className="p-4 rounded-full bg-primary/5 border border-primary/10">
            <Compass className="size-10 text-primary animate-pulse" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-black tracking-tight text-foreground">Route Lost</h1>
          <p className="text-xs text-muted-foreground leading-relaxed max-w-[280px] mx-auto">
            The requested chat coordinate or secure chamber does not exist or has been deleted.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary/90 transition-all shadow-md shadow-primary/10"
        >
          Return to Dashboard <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
