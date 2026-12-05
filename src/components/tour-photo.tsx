import Image from "next/image";

/**
 * Tour picture. Seeded tours use free photos of their city (`/tours/*.jpg`, Wikimedia Commons, credits in
 * public/tours/credits.json); tours that Pathmakers created themselves may still hold an emoji, shown on a tint.
 */
export function TourPhoto({
  src,
  alt,
  className = "h-14 w-14",
  rounded = "rounded-md",
  sizes = "112px",
  priority = false,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  rounded?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (src && src.startsWith("/")) {
    return (
      <span className={`relative block shrink-0 overflow-hidden bg-brand-tint ${rounded} ${className}`}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </span>
    );
  }
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center bg-brand-tint text-3xl ${rounded} ${className}`}>
      {src || "🎫"}
    </span>
  );
}

/** First picture of a tour (comma-separated list). */
export function firstPhoto(photos: string, fallback?: string) {
  return photos.split(",").map((s) => s.trim()).filter(Boolean)[0] ?? fallback ?? "";
}
