"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  useDisableShare,
  useGenerateShareLink,
  useRegenerateShareToken,
} from "@/hooks/useAlbums";
import { buildPublicShareUrl, formatDateTime } from "@/lib/utils";
import {
  parseMaxSelectionLimit,
  shareSettingsSchema,
  type ShareSettingsFormValues,
} from "@/schemas/album.schema";
import type { AlbumResponseDTO, ShareResponseDTO } from "@/types/album.types";

interface ShareLinkDialogProps {
  album: AlbumResponseDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ShareLinkDialog({
  album,
  open,
  onOpenChange,
}: ShareLinkDialogProps) {
  const albumId = album?.id ?? "";
  const generateMutation = useGenerateShareLink(albumId);
  const disableMutation = useDisableShare(albumId);
  const regenerateMutation = useRegenerateShareToken(albumId);

  const [shareMeta, setShareMeta] = useState<ShareResponseDTO | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<ShareSettingsFormValues>({
    resolver: zodResolver(shareSettingsSchema),
    defaultValues: {
      expiryDays: 7,
      allowDownload: false,
      allowSelection: true,
      maxSelectionLimit: "",
    },
  });

  useEffect(() => {
    if (open && album) {
      setShareMeta(null);
      setCopied(false);
      reset({
        expiryDays: album.expiryDays ?? 7,
        allowDownload: album.allowDownload ?? false,
        allowSelection: album.allowSelection ?? true,
        maxSelectionLimit:
          album.maxSelectionLimit != null ? String(album.maxSelectionLimit) : "",
      });
    }
  }, [open, album, reset]);

  if (!album) return null;

  const isEnabled = shareMeta ? shareMeta.shareEnabled : album.shareEnabled;
  const activeToken = shareMeta?.shareToken ?? album.shareToken;
  const publicUrl = activeToken ? buildPublicShareUrl(activeToken) : "";
  const isBusy =
    generateMutation.isPending ||
    disableMutation.isPending ||
    regenerateMutation.isPending;

  const handleCopy = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      toast.success("Guest share link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy link to clipboard");
    }
  };

  const handleShareWhatsApp = () => {
    if (!publicUrl || !album) return;
    const message = [
      `Hello! 💕 Your wedding gallery *"${album.title}"* is ready for viewing & photo selection.`,
      "",
      `🔗 Gallery Link: ${publicUrl}`,
      "",
      "Tap the ❤️ heart icon on your favorite photos and submit your final selection when done! ✨",
    ].join("\n");
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const onSaveShareSettings = async (values: ShareSettingsFormValues) => {
    const updated = await generateMutation.mutateAsync({
      expiryDays: values.expiryDays,
      allowDownload: values.allowDownload,
      allowSelection: values.allowSelection,
      maxSelectionLimit: parseMaxSelectionLimit(values.maxSelectionLimit),
    });
    setShareMeta(updated);
  };

  const handleTogglePublicAccess = async (checked: boolean) => {
    if (checked) {
      const current = getValues();
      const parsedExpiry = Number(current.expiryDays);
      const updated = await generateMutation.mutateAsync({
        expiryDays:
          Number.isFinite(parsedExpiry) && parsedExpiry >= 1 ? parsedExpiry : 7,
        allowDownload: current.allowDownload,
        allowSelection: current.allowSelection,
        maxSelectionLimit: parseMaxSelectionLimit(current.maxSelectionLimit),
      });
      setShareMeta(updated);
    } else {
      await disableMutation.mutateAsync();
      setShareMeta((prev) =>
        prev ? { ...prev, shareEnabled: false } : null
      );
    }
  };

  const handleRegenerate = async () => {
    const updated = await regenerateMutation.mutateAsync();
    setShareMeta(updated);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <DialogTitle className="font-serif text-xl font-medium">
              Share gallery
            </DialogTitle>
            {isEnabled ? (
              <Badge variant="success">
                <Globe className="h-3 w-3" />
                Live
              </Badge>
            ) : (
              <Badge variant="secondary">
                <Lock className="h-3 w-3" />
                Private
              </Badge>
            )}
          </div>
          <DialogDescription>
            Control public guest access, link expiry, and client proofing
            permissions for <span className="font-medium text-foreground">{album.title}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-1">
          <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/40 px-4 py-3.5">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-foreground">
                Public guest access
              </p>
              <p className="text-xs text-muted-foreground">
                Anyone with the link can view this album without signing in.
              </p>
            </div>
            <Switch
              checked={isEnabled}
              disabled={isBusy}
              onCheckedChange={(checked) => void handleTogglePublicAccess(checked)}
              aria-label="Toggle public gallery access"
            />
          </div>

          {isEnabled && publicUrl ? (
            <div className="space-y-2">
              <Label htmlFor="share-url">Guest link</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="share-url"
                  value={publicUrl}
                  readOnly
                  className="font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => void handleCopy()}
                  title="Copy link"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  asChild
                  title="Open guest view"
                >
                  <a href={publicUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleShareWhatsApp}
                className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Share on WhatsApp
              </Button>
              {shareMeta?.expiresAt ? (
                <p className="text-xs text-muted-foreground">
                  Expires on {formatDateTime(shareMeta.expiresAt)}
                </p>
              ) : null}
            </div>
          ) : null}

          <Separator />

          <form
            onSubmit={handleSubmit(onSaveShareSettings)}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="expiry-days">Link expiry (days)</Label>
                <Input
                  id="expiry-days"
                  type="number"
                  min={1}
                  max={365}
                  disabled={isBusy}
                  {...register("expiryDays")}
                />
                {errors.expiryDays ? (
                  <p className="text-xs text-destructive">
                    {errors.expiryDays.message}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isBusy || !isEnabled}
                  onClick={() => void handleRegenerate()}
                  className="w-full"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${
                      regenerateMutation.isPending ? "animate-spin" : ""
                    }`}
                  />
                  Regenerate token
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="share-max-selection">
                Max Photos Client Can Select
              </Label>
              <Input
                id="share-max-selection"
                type="number"
                min={1}
                step={1}
                placeholder="Leave blank for unlimited"
                disabled={isBusy}
                {...register("maxSelectionLimit")}
              />
              <p className="text-[11px] text-muted-foreground">
                Leave blank for unlimited selections.
              </p>
              {errors.maxSelectionLimit ? (
                <p className="text-xs text-destructive">
                  {errors.maxSelectionLimit.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Allow client selection & comments
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Let guests mark favorite photos and leave notes for retouching.
                  </p>
                </div>
                <Controller
                  control={control}
                  name="allowSelection"
                  render={({ field }) => (
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isBusy}
                    />
                  )}
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Allow photo downloads
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Show single and bulk download controls on the public gallery.
                  </p>
                </div>
                <Controller
                  control={control}
                  name="allowDownload"
                  render={({ field }) => (
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isBusy}
                    />
                  )}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Close
              </Button>
              <Button type="submit" disabled={isBusy}>
                {generateMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : isEnabled ? (
                  "Update share settings"
                ) : (
                  "Enable & generate link"
                )}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
