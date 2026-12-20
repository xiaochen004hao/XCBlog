import { posts } from "../lib/content";
export function CoverArt({
  seed,
  className = "",
}: {
  seed: string;
  className?: string;
}) {
  const i = Math.max(
    0,
    posts.findIndex((p) => p.slug === seed),
  );
  return (
    <img
      loading="lazy"
      alt=""
      src={seed === "cover-image" ? "/cover.webp" : `/scene${i % 4}.webp`}
      className={`object-cover ${className}`}
    />
  );
}
