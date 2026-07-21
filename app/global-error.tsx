"use client";

import { ShieldAlert, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body className="fixed inset-0 flex flex-col items-center justify-center bg-zinc-950 text-white select-none p-4 font-sans">
        <div className="w-full max-w-sm rounded-[24px] border border-red-500/20 bg-zinc-900/80 backdrop-blur-md p-8 shadow-2xl text-center space-y-6 animate-in fade-in duration-300">
          <div className="flex justify-center">
            <div className="p-4 rounded-full bg-red-500/5 border border-red-500/10">
              <ShieldAlert className="size-10 text-red-500 animate-bounce" />
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight">System Crash Exception</h1>
            <p className="text-xs text-slate-400 leading-relaxed max-w-[280px] mx-auto">
              An unexpected operational fault has occurred at the decryption or rendering layer.
            </p>
          </div>

          <button
            onClick={() => reset()}
            className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-red-600 text-white hover:bg-red-500 transition-all shadow-md shadow-red-600/10 cursor-pointer"
          >
            <RefreshCw className="size-3.5" /> Re-initialize Client Console
          </button>
        </div>
      </body>
    </html>
  );
}
