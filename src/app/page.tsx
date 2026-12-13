"use client";

import { ArrowRight, Camera, CheckCircle2, CloudUpload, Share2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { Button } from "@/components/ui/button";
import { getStoredToken } from "@/lib/api-client";

export default function LandingPage() {
  const router = useRouter();
  const [checkedAuth, setCheckedAuth] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    if (token) {
      router.replace("/albums");
      return;
    }
    setCheckedAuth(true);
  }, [router]);

  if (!checkedAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-foreground" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border/70">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Camera className="h-4 w-4" />
            </span>
            <span className="font-serif text-lg font-semibold tracking-tight">
              Lumière
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/register">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Wedding Gallery Studio
          </p>
          <h1 className="mt-4 font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
            Deliver timeless wedding albums at effortless scale.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            Batch upload hundreds of wedding photographs with automatic browser
            optimization, share private proofing links with couples, and track
            selections in real time.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild>
              <Link href="/register">
                Create studio account
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/login">Sign in to dashboard</Link>
            </Button>
          </div>
        </div>

        <div className="mt-20 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-6">
            <CloudUpload className="h-5 w-5 text-foreground" />
            <h2 className="mt-4 text-sm font-semibold text-foreground">
              High-Volume Batch Uploads
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Drop 100+ photos or entire folders. Client-side WebP thumbnails
              stream concurrently directly to S3.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <Share2 className="h-5 w-5 text-foreground" />
            <h2 className="mt-4 text-sm font-semibold text-foreground">
              Instant Guest Galleries
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Generate time-limited public links with granular download and
              selection permissions — no guest login required.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <CheckCircle2 className="h-5 w-5 text-foreground" />
            <h2 className="mt-4 text-sm font-semibold text-foreground">
              Streamlined Proofing
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Couples favorite images and attach retouching notes directly from
              the full-screen lightbox.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
