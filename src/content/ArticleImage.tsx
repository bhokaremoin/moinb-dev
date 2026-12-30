import Image from "next/image";

/** A Markdown image. `title` is the optional caption: `![alt](./image.webp "caption")`. */
export function ArticleImage({
  src,
  alt,
  title,
  width,
  height,
}: {
  src: string;
  alt: string;
  title?: string;
  width: number;
  height: number;
}) {
  return (
    <figure className="article-figure">
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes="(max-width: 700px) 100vw, 640px"
        className="border-line h-auto max-w-full rounded-lg border"
      />
      {title && <figcaption>{title}</figcaption>}
    </figure>
  );
}
