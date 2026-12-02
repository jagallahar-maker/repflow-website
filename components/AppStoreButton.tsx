import { downloadLabel, downloadUrl } from "@/lib/app-links";

/**
 * The site's one download button. Every page uses it, so the TestFlight →
 * App Store switch is a single line in lib/app-links.ts (APP_STORE_LIVE).
 */
export default function AppStoreButton({
  variant = "primary",
  className = "",
}: {
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const look =
    variant === "primary"
      ? "bg-brand text-black hover:opacity-90"
      : "border border-zinc-800 text-white hover:border-zinc-600";

  return (
    <a
      href={downloadUrl()}
      className={`inline-flex items-center justify-center rounded-full px-8 py-4 font-bold transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand ${look} ${className}`}
    >
      {downloadLabel()}
    </a>
  );
}
