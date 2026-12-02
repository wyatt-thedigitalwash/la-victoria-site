import type { Metadata } from "next";
import Image from "next/image";
import BrandButton from "@/components/BrandButton";
import GiftCardFaq from "@/components/GiftCardFaq";
import GiftCardVisual from "@/components/GiftCardVisual";
import PageHero from "@/components/PageHero";
import ScrollReveal from "@/components/ScrollReveal";
import SiteFooter from "@/components/SiteFooter";
import { TOAST_GIFT_CARD_SHOP_URL } from "@/lib/restaurant";

const TITLE = "Gift Cards | La Victoria — Tampa";
const DESCRIPTION =
  "Give the gift of La Victoria. Send an eGift card for upscale Mexican dining in downtown Tampa, delivered by email instantly or on the date you choose.";

export const metadata: Metadata = {
  title: "Gift Cards",
  description: DESCRIPTION,
  alternates: { canonical: "/gift-cards" },
  openGraph: {
    type: "website",
    siteName: "La Victoria",
    title: TITLE,
    description: DESCRIPTION,
    url: "/gift-cards",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og-image.png"],
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://lavictoriatampa.com" },
    {
      "@type": "ListItem",
      position: 2,
      name: "Gift Cards",
      item: "https://lavictoriatampa.com/gift-cards",
    },
  ],
};

const SOFT_TEXT = "rgba(252, 233, 199, 0.7)";

function SectionHeading({ children, className = "" }: { children: string; className?: string }) {
  return (
    <h2
      className={`font-body text-[clamp(28px,4vw,40px)] font-light italic leading-[1.3] ${className}`}
      style={{ color: "#FCE9C7" }}
    >
      {children}
    </h2>
  );
}

export default function GiftCardsPage() {
  return (
    <main id="main-content" style={{ background: "#221A0E" }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* ── Hero ── */}
      <PageHero
        title="Give the Gift of La Victoria"
        tall
        background={
          <>
            <Image
              src="/assets/photos/cantina-trio.jpg"
              alt="Three colorful cocktails on a dark table at La Victoria"
              fill
              sizes="100vw"
              priority
              className="object-cover object-center"
            />
            <div className="absolute inset-0" style={{ background: "rgba(34, 26, 14, 0.68)" }} />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_50%,_rgba(34,26,14,0.75)_0%,_transparent_75%)]" />
          </>
        }
      >
        <p className="font-body text-[16px] font-normal leading-[1.8] max-w-[520px]" style={{ color: "#FCE9C7" }}>
          A night at our table, sent straight to their inbox. For birthdays,
          thank-yous, and every reason in between.
        </p>
        <BrandButton
          href={TOAST_GIFT_CARD_SHOP_URL}
          external
          nofollow
          ariaLabel="Buy a Gift Card (opens Toast in a new tab)"
          className="mt-8"
        >
          Buy a Gift Card
        </BrandButton>
      </PageHero>

      {/* ── The Card + How It Works ── */}
      <section data-bg="dark" className="px-6 py-20 md:py-32">
        <div className="mx-auto grid max-w-[1100px] grid-cols-1 items-center gap-12 md:grid-cols-2 md:gap-20">
          <ScrollReveal>
            <GiftCardVisual />
          </ScrollReveal>

          <ScrollReveal delay={150} className="text-center md:text-left">
            <SectionHeading className="mb-6">How It Works</SectionHeading>
            <p className="font-body text-[16px] font-normal leading-[1.9]" style={{ color: SOFT_TEXT }}>
              Pick an amount and write a personal note. We&apos;ll email the
              gift card right away, or hold it for the day you choose. When
              they come in, they show it to their server and we take it from
              there.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section data-bg="dark" className="px-6 py-20 md:py-32">
        <div className="mx-auto max-w-[760px]">
          <ScrollReveal className="text-center">
            <SectionHeading className="mb-12 md:mb-16">Questions, Answered</SectionHeading>
          </ScrollReveal>
          <ScrollReveal delay={150}>
            <GiftCardFaq />
          </ScrollReveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
