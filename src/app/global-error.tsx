"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#faf9f7] px-4 text-center text-[#181615] antialiased dark:bg-[#0d0d0d] dark:text-[#f5f3ef]">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10 text-red-600">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Application error
        </h1>
        <p className="mt-2 max-w-md text-sm opacity-75">
          {error.message || "A critical error occurred. Please reload the page."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1c1917] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 dark:bg-[#f5f3ef] dark:text-[#121110]"
        >
          <RefreshCw className="h-4 w-4" />
          Reload application
        </button>
      </body>
    </html>
  );
}
