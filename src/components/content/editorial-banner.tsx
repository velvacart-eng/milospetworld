import Image from "next/image";

export function EditorialBanner({ src }: { src: string }) {
  return (
    <div className="relative mt-6 aspect-[4/3] sm:aspect-[2/1] w-full max-w-3xl overflow-hidden rounded-[var(--radius-card)] bg-soft-green">
      <Image src={src} alt="" fill sizes="(max-width: 768px) 100vw, 768px" className="object-cover object-[center_42%]" />
    </div>
  );
}
