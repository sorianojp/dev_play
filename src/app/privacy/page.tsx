import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | DevPlay",
  description:
    "How DevPlay handles your local developer profile, submitted games, playable browser embeds, upvotes, comments, and theme preferences.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-6 lg:px-8">
      <div className="mb-10 border-b border-[var(--border)] pb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          Legal &amp; Privacy
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm text-[var(--text-muted)]">
          Last updated: December 3, 2026 · Applies to{" "}
          <strong className="text-[var(--text)]">DevPlay</strong> (
          <code className="rounded-md bg-[var(--bg-muted)] px-1.5 py-0.5 text-xs text-[var(--text)]">
            devplay.mycampus.ph
          </code>
          )
        </p>
      </div>

      <div className="space-y-8 text-[15px] leading-relaxed text-[var(--text-muted)]">
        <section className="rounded-3xl bg-[var(--bg-elevated)] p-6 sm:p-7">
          <h2 className="text-lg font-bold text-[var(--text)]">
            Plain-English Summary
          </h2>
          <p className="mt-2">
            DevPlay is designed to be{" "}
            <strong className="text-[var(--text)]">
              local-first and privacy-respecting
            </strong>
            . You can browse showcased games, play browser demos, upvote titles,
            and test submitting your own game without handing over personal
            tracking data. We do not run third-party ad networks, do not use
            cross-site tracking cookies, and never sell your data.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-[var(--text)]">
            1. Data Stored Locally in Your Browser
          </h2>
          <p className="mt-2">
            By default, DevPlay stores your showcase state directly in your
            browser&apos;s{" "}
            <code className="rounded-md bg-[var(--bg-muted)] px-1.5 py-0.5 text-xs text-[var(--text)]">
              localStorage
            </code>{" "}
            (under{" "}
            <code className="rounded-md bg-[var(--bg-muted)] px-1.5 py-0.5 text-xs text-[var(--text)]">
              devplay_store_v1
            </code>{" "}
            and{" "}
            <code className="rounded-md bg-[var(--bg-muted)] px-1.5 py-0.5 text-xs text-[var(--text)]">
              devplay-color-scheme
            </code>
            ). This includes your active developer profile, submitted games,
            uploaded cover artwork, upvotes, comments, followed developers, and
            light/dark theme preference. This data stays on your device unless a
            cloud backend is explicitly configured.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-[var(--text)]">
            2. Developer Profiles &amp; Submitted Games
          </h2>
          <p className="mt-2">
            When you create a developer profile or publish a game on{" "}
            <Link
              href="/submit"
              className="font-medium text-[var(--accent)] hover:underline"
            >
              /submit
            </Link>
            , you choose what information to share:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>Display name, handle, tagline, bio, location, and optional links</li>
            <li>Game title, description, genre, platforms, tags, and version info</li>
            <li>Cover artwork, screenshots, and optional store, repository, or embed URLs</li>
            <li>Community comments and upvotes you post on game pages</li>
          </ul>
          <p className="mt-3">
            Please avoid uploading sensitive or confidential files when testing
            cover image uploads or external embed URLs.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-[var(--text)]">
            3. Playable In-Browser Embeds
          </h2>
          <p className="mt-2">
            Built-in browser demos run locally inside a sandboxed{" "}
            <code className="rounded-md bg-[var(--bg-muted)] px-1.5 py-0.5 text-xs text-[var(--text)]">
              &lt;iframe&gt;
            </code>
            . If a developer links an external playable build (such as an
            itch.io or third-party WebGL host), launching that embed loads
            content from that external provider and is subject to that
            provider&apos;s own privacy policy. Embeds never auto-run until you
            explicitly click to launch them.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-[var(--text)]">
            4. No Ad Trackers or Data Brokers
          </h2>
          <p className="mt-2">
            DevPlay does not embed advertising SDKs, behavioral profiling
            scripts, or third-party tracking pixels. External links to stores or
            code repositories open in a new tab only when you click them.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-[var(--text)]">
            5. Managing &amp; Clearing Your Data
          </h2>
          <p className="mt-2">You have full control over your local data:</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              <strong className="text-[var(--text)]">Reset demo data:</strong>{" "}
              Open the account switcher in the navigation bar and click{" "}
              <strong className="text-[var(--text)]">Reset demo data</strong>{" "}
              at any time to wipe your local changes and restore the default
              showcase.
            </li>
            <li>
              <strong className="text-[var(--text)]">Browser storage:</strong>{" "}
              You can also clear site data directly through your browser&apos;s
              privacy settings.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
