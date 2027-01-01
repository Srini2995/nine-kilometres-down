/* Made ahead of time by scripts/make-pictures.mjs, in every size and format needed, so nothing is resized while people wait. */
import made from "@/content/pictures.json";

type Shape = keyof typeof made.shapes;

/** Every saved width of one picture, for the browser to choose from. */
const widths = (name: string, shape: Shape, type: "avif" | "webp") => made.shapes[shape][type].map((w: number) => `${made.folder}/${name}-${w}.${type} ${w}w`).join(", ");

/**
 * How wide a picture is drawn when it has to cover a whole screen: as wide as the screen, or wider when its height is what counts.
 * Telling the browser this is what stops it from choosing a file that is too small.
 */
const cover = (shape: Shape) => { const [w, h] = made.shapes[shape].size as [number, number]; return `max(100vw, ${Math.ceil((w / h) * 100)}vh)`; };

interface Props { id: string; alt: string; eager?: boolean; className?: string }

/** A stop on the dive, filling the screen. Phones and tablets get pictures drawn for a tall screen, not a slice of a wide one. */
export function Still({ id, alt, eager, className }: Props) {
  const [w, h] = made.shapes.wide.size;
  return (
    <picture>
      {(["phone", "tall"] as const).flatMap((shape) => (["avif", "webp"] as const).map((type) => (
        <source key={shape + type} media={shape === "phone" ? "(max-aspect-ratio: 13/20)" : "(max-aspect-ratio: 85/100)"} type={`image/${type}`} srcSet={widths(`${id}-${shape}`, shape, type)} sizes={cover(shape)} />
      )))}
      <source type="image/avif" srcSet={widths(`${id}-wide`, "wide", "avif")} sizes={cover("wide")} />
      <img className={className} src={`${made.folder}/${id}-wide-${made.shapes.wide.webp[0]}.webp`} alt={alt} width={w} height={h} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" />
    </picture>
  );
}

/** One animal on its own, for the field guide. `sizes` says how wide it is drawn. */
export function Portrait({ id, sizes, alt, eager, className }: Props & { sizes: string }) {
  const [w, h] = made.shapes.card.size;
  return (
    <picture>
      <source type="image/avif" srcSet={widths(`${id}-card`, "card", "avif")} sizes={sizes} />
      <img className={className} src={`${made.folder}/${id}-card-${made.shapes.card.webp[0]}.webp`} alt={alt} width={w} height={h} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} decoding="async" />
    </picture>
  );
}
