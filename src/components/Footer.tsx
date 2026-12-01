"use client";

import { FEATURE_REQUEST_EMAIL } from "@/lib/constants";

/**
 * The address is assembled only on click, so it never appears in the static
 * HTML that spam scrapers crawl.
 */
function openFeatureRequest() {
  const address = `${FEATURE_REQUEST_EMAIL.user}@${FEATURE_REQUEST_EMAIL.domain}`;
  const subject = "Feature request: Bling Out My Deck";
  const body = [
    "What would you like Bling Out My Deck to do?",
    "",
    "",
    "Why would it help you?",
    "",
    "",
    `(Sent from ${window.location.href})`,
  ].join("\n");
  window.location.href = `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-gray-800 bg-navy-dark/50">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-gold/15 bg-gold/5 px-6 py-5 text-center sm:flex-row sm:text-left">
          <div>
            <p className="font-semibold text-gray-100">Got an idea for the site?</p>
            <p className="text-sm text-gray-400">
              A filter you wish existed, a card we priced wrong — tell me.
            </p>
          </div>
          <button
            type="button"
            onClick={openFeatureRequest}
            className="flex flex-none items-center gap-2 rounded-lg border border-gold/50 px-5 py-2.5 text-sm font-semibold text-gold transition-colors hover:bg-gold hover:text-navy-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
          >
            <svg aria-hidden className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            Request a feature
          </button>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 text-xs text-gray-500 md:flex-row">
          <div className="space-y-1 text-center md:text-left">
            <p>
              Card data provided by{" "}
              <a
                href="https://scryfall.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 underline underline-offset-2 hover:text-gold"
              >
                Scryfall
              </a>
              . Prices are estimates updated daily.
            </p>
            <p>
              Bling Out My Deck is not affiliated with Wizards of the Coast.
              Magic: The Gathering is a trademark of Wizards of the Coast LLC.
            </p>
          </div>
          <div className="space-y-1 text-center md:text-right">
            <p>Card purchase links may include affiliate tags.</p>
            <p className="text-gray-600">
              &copy; {new Date().getFullYear()} Bling Out My Deck
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
