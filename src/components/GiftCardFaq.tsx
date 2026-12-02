import Faq, { type FaqItem } from "@/components/Faq";

const LINK = "underline underline-offset-4 transition-colors duration-300 hover:text-[#F4D47C]";

const QUESTIONS: FaqItem[] = [
  {
    question: "How do I use my gift card?",
    answer:
      "Show your gift card at the restaurant, on your phone or printed, and our team will apply it to your check.",
  },
  {
    question: "Can I send it to someone else?",
    answer:
      "Yes. Enter their email address at checkout, add a personal message, and choose when it should arrive.",
  },
  {
    question: "What if I didn't receive my gift card?",
    answer: (
      <>
        First, check your spam or promotions folder. If it isn&apos;t there, email us at{" "}
        <a
          href="mailto:operations@lavictoriatampa.com"
          className={LINK}
          style={{ color: "#FCE9C7" }}
        >
          operations@lavictoriatampa.com
        </a>{" "}
        and we&apos;ll help.
      </>
    ),
  },
];

export default function GiftCardFaq() {
  return <Faq items={QUESTIONS} />;
}
