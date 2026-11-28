import Image from "next/image";
import Link from "next/link";

type ShopCardProps = {
  href: string;
  imageSrc: string | null;
  title: string;
  subtitle?: string;
  badge?: string | null;
  soldOut?: boolean;
  cta: string;
  /** Category tiles: the button takes the title's place, with the subtitle under it. */
  inline?: boolean;
};

export default function ShopCard({
  href,
  imageSrc,
  title,
  subtitle,
  badge,
  soldOut,
  cta,
  inline,
}: ShopCardProps) {
  const heading = (
    <h2
      className="font-serif text-2xl leading-tight group-hover:opacity-70 transition-opacity"
      style={{ color: "#1a0a0e" }}
    >
      {title}
    </h2>
  );
  const button = (
    <span
      className={`inline-flex w-fit shrink-0 text-xs font-bold tracking-widest uppercase px-5 py-3 text-white transition-all duration-200 ${
        soldOut
          ? "bg-[#c4a882]"
          : "bg-[#971B2E] group-hover:bg-[#6f1322] group-hover:-translate-y-0.5 group-hover:shadow-[0_3px_0_#FFB81C] group-focus-visible:bg-[#6f1322] group-focus-visible:-translate-y-0.5 group-focus-visible:shadow-[0_3px_0_#FFB81C]"
      }`}
    >
      {cta}
    </span>
  );

  return (
    <Link href={href} className="group flex flex-col gap-4">
      <div className="relative w-full overflow-hidden" style={{ aspectRatio: "4/5" }}>
        {imageSrc ? (
          <Image
            src={imageSrc}
            alt={title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <div className="w-full h-full" style={{ backgroundColor: "#e8d9be" }} />
        )}
        {badge && (
          <span
            className="absolute top-3 left-3 text-[10px] font-bold tracking-[0.2em] uppercase px-2.5 py-1.5"
            style={{ backgroundColor: soldOut ? "#1a0a0e" : "#971B2E", color: "#fff" }}
          >
            {badge}
          </span>
        )}
      </div>
      {inline ? (
        <div className="flex flex-col gap-2">
          {button}
          {subtitle && (
            <p className="font-serif text-base" style={{ color: "#1a0a0e" }}>
              {subtitle}
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            {heading}
            {subtitle && (
              <p className="font-serif text-lg" style={{ color: "#971B2E" }}>
                {subtitle}
              </p>
            )}
          </div>
          {button}
        </>
      )}
    </Link>
  );
}
