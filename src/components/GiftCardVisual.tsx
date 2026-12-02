import Image from "next/image";

/**
 * The gift card as it would be printed: brand-kit terracotta paper with the
 * "All of This Is For You" phrase mark and the arch icon, both in cream.
 */
export default function GiftCardVisual() {
  return (
    <div
      className="relative mx-auto aspect-[1.586/1] w-full max-w-[480px] overflow-hidden rounded-[14px]"
      style={{
        backgroundColor: "#4D1807",
        boxShadow: "0 30px 50px -24px rgba(0, 0, 0, 0.8), 0 2px 4px rgba(0, 0, 0, 0.3)",
      }}
    >
      <Image
        src="/assets/gift-card/terracotta-paper.jpg"
        alt=""
        fill
        sizes="(max-width: 768px) 90vw, 480px"
        className="object-cover"
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <Image
          src="/assets/gift-card/all-of-this-is-for-you-cream.svg"
          alt="La Victoria gift card reading All of This Is For You"
          width={692}
          height={550}
          className="h-auto w-[54%]"
        />
      </div>
      <Image
        src="/assets/gift-card/arch-outline-cream.svg"
        alt=""
        width={402}
        height={497}
        className="absolute bottom-[6%] right-[5%] h-auto w-[7%]"
      />
    </div>
  );
}
