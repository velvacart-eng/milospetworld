import Image from "next/image";

export function EditorialBanner({ src }: { src: string }) {
  return (
    <div className="relative mt-6 aspect-[3/2] w-full sm:aspect-[2/1] overflow-hidden rounded-[var(--radius-card)] bg-soft-green">
      <Image src={src} alt="" fill loading="eager" sizes="(min-width: 1344px) 1280px, 100vw" className="object-cover object-center" />
    </div>
  );
}
