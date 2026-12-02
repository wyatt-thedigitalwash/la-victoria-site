import type { Metadata } from "next";
import Image from "next/image";
import BrandButton from "@/components/BrandButton";
import Faq, { type FaqItem } from "@/components/Faq";
import PageHero from "@/components/PageHero";
import ScrollReveal from "@/components/ScrollReveal";
import SiteFooter from "@/components/SiteFooter";
import ParkingList from "@/components/parking/ParkingList";

const TITLE = "Parking | La Victoria — Tampa";
const DESCRIPTION =
  "Where to park for La Victoria in downtown Tampa: two complimentary hours in The AVE garage next door with validation, plus four more garages and lots within a five-minute walk.";

export const metadata: Metadata = {
  title: "Parking",
  description: DESCRIPTION,
  alternates: { canonical: "/parking" },
  openGraph: {
    type: "website",
    siteName: "La Victoria",
    title: TITLE,
    description: DESCRIPTION,
    url: "/parking",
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
    { "@type": "ListItem", position: 2, name: "Parking", item: "https://lavictoriatampa.com/parking" },
  ],
};

const QUESTIONS: FaqItem[] = [
  {
    question: "Is parking free?",
    answer:
      "The first two hours in The AVE garage are complimentary when you validate at the host stand. The other garages and lots set their own rates.",
  },
  {
    question: "What about Straz Center show nights?",
    answer:
      "Garages around the Straz fill up before curtain, and rates often go up. Give yourself a few extra minutes, or come in for dinner early and park before the crowd.",
  },
  {
    question: "Where should a rideshare drop me off?",
    answer:
      "Set your drop-off to 105 W. Tyler Street. Our front door is on Tyler Street, just off Ashley Drive.",
  },
];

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

export default function ParkingPage() {
  return (
    <main id="main-content" style={{ background: "#221A0E" }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* ── Hero ── */}
      <PageHero
        title="Parking"
        large
        tall
        background={
          <>
            <Image
              src="/assets/photos/space-storefront.jpg"
              alt="La Victoria storefront with its sign and glass doors on Tyler Street"
              fill
              sizes="100vw"
              priority
              className="object-cover object-[center_40%]"
            />
            <div className="absolute inset-0" style={{ background: "rgba(34, 26, 14, 0.7)" }} />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_50%,_rgba(34,26,14,0.75)_0%,_transparent_75%)]" />
          </>
        }
      >
        <p className="font-body text-[16px] font-normal leading-[1.8] max-w-[540px]" style={{ color: "#FCE9C7" }}>
          Park in The AVE garage, right in our building, and the first two
          hours are on us. Four more garages and lots are within a five-minute
          walk.
        </p>
        <BrandButton href="#where-to-park" className="mt-8">
          See Where to Park
        </BrandButton>
      </PageHero>

      {/* ── Where to park ── */}
      <section
        id="where-to-park"
        data-bg="dark"
        className="px-6 py-20 md:py-32"
        style={{ scrollMarginTop: "calc(var(--banner-height, 0px) + 40px)" }}
      >
        <div className="mx-auto max-w-[760px]">
          <ScrollReveal className="text-center">
            <SectionHeading className="mb-12 md:mb-16">Where to Park</SectionHeading>
          </ScrollReveal>
          <ScrollReveal delay={150}>
            <ParkingList />
            <p className="mt-6 font-body text-[14px] font-normal leading-[1.8]" style={{ color: "rgba(252, 233, 199, 0.55)" }}>
              Each garage and lot sets its own rates, and they run higher on
              Straz Center show nights.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section data-bg="dark" className="px-6 py-20 md:py-32">
        <div className="mx-auto max-w-[760px]">
          <ScrollReveal className="text-center">
            <SectionHeading className="mb-12 md:mb-16">Good to Know</SectionHeading>
          </ScrollReveal>
          <ScrollReveal delay={150}>
            <Faq items={QUESTIONS} />
          </ScrollReveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
