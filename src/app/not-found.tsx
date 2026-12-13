import { ArrowLeft, Compass } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs">
        <Compass className="h-5 w-5" />
      </div>
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
        404
      </p>
      <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-foreground">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        The gallery or page you are looking for does not exist or may have been
        moved.
      </p>
      <div className="mt-7">
        <Button asChild>
          <Link href="/albums">
            <ArrowLeft className="h-4 w-4" />
            Return to dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}
