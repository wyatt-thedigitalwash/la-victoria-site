export type FaqItem = { question: string; answer: React.ReactNode };

/** Native details/summary: keyboard and screen reader support with no client JavaScript. */
export default function Faq({ items }: { items: FaqItem[] }) {
  return (
    <div style={{ borderBottom: "1px solid rgba(244, 212, 124, 0.18)" }}>
      {items.map((item) => (
        <details
          key={item.question}
          className="group"
          style={{ borderTop: "1px solid rgba(244, 212, 124, 0.18)" }}
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
            <h3
              className="font-body text-[16px] font-medium leading-[1.5] md:text-[17px]"
              style={{ color: "#FCE9C7" }}
            >
              {item.question}
            </h3>
            <span
              aria-hidden="true"
              className="relative h-3 w-3 shrink-0 transition-transform duration-500 ease-out group-open:rotate-45"
            >
              <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-[#F4D47C]" />
              <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[#F4D47C]" />
            </span>
          </summary>
          <p
            className="pb-6 pr-10 font-body text-[15px] leading-[1.8]"
            style={{ color: "rgba(252, 233, 199, 0.75)" }}
          >
            {item.answer}
          </p>
        </details>
      ))}
    </div>
  );
}
