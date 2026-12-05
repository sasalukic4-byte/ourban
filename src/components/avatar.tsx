import Image from "next/image";

/**
 * Profile picture. Ourbanites have photos (`/avatars/*.jpg`: AI-generated faces of people who do not exist,
 * demo only); everyone else still has an emoji, shown on a coral circle (coral = human details in the brand).
 */
export function Avatar({ src, name, size = 40, className = "" }: { src: string | null | undefined; name: string; size?: number; className?: string }) {
  const isPhoto = !!src && src.startsWith("/");
  if (isPhoto) {
    return (
      <Image
        src={src}
        alt={name}
        width={size}
        height={size}
        className={`shrink-0 rounded-pill object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-pill bg-coral/25 ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.5) }}
    >
      {src || name.slice(0, 1)}
    </span>
  );
}
