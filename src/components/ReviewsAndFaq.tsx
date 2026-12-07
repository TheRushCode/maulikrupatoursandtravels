import { useState } from 'react';
import { ChevronDown, Star } from 'lucide-react';
import { FaqItem, Testimonial } from '../types';

interface ReviewsAndFaqProps {
  testimonials: Testimonial[];
  faqs: FaqItem[];
}

export function ReviewsAndFaq({ testimonials, faqs }: ReviewsAndFaqProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id ?? null);

  return (
    <section
      id="why-us"
      className="py-14 sm:py-20 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800/80"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {testimonials.length > 0 && <div>
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
              04. Families &amp; Groups Who Travel With Us
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white text-balance">
              Punctual pickups, clean cabins, and steady hill driving.
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((review) => (
              <figure
                key={review.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
              >
                <div>
                  <div className="flex items-center gap-1 text-amber-500" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-4 w-4 fill-amber-500 text-amber-500"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <blockquote className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    “{review.quote}”
                  </blockquote>
                </div>

                <figcaption className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-950 dark:text-white">
                    {review.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {review.city} · {review.tripSummary}
                  </p>
                  <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                    {review.vehicleUsed} · {review.dateLabel}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>}

        {/* FAQ Accordion */}
        <div className="mt-16 sm:mt-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
              05. Frequently Asked Questions
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white text-balance">
              Clear rules before you start the journey.
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
              Everything you need to know about minimum daily running kilometers, tolls, night
              driving allowances, and advance booking for our upcoming 17/20-seater Tempo Traveller.
            </p>
          </div>

          <div className="lg:col-span-7 divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            {faqs.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="flex w-full min-h-[56px] items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-amber-500"
                  >
                    <span className="text-sm sm:text-base font-semibold text-slate-950 dark:text-white">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-amber-500' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
