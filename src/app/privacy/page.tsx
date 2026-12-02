import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What the Buildemics Student Directory stores, who can see it, and how students can remove it.",
  alternates: { canonical: "/privacy" },
};

const sections: [string, string[]][] = [
  [
    "Nothing is public without consent",
    [
      "A profile is private by default. It appears in the directory, on its own page, in the sitemap and in llms.txt only after the student turns on “Show my profile in the Buildemics public directory” and publishes it. Turning consent off removes it from all of those on the next request.",
      "Students can also hide their school, grade, location and each link individually. Hidden fields are removed on the server, so they appear nowhere on the public site.",
    ],
  ],
  [
    "What we store",
    [
      "When a student signs in with Google we receive their name, email address and profile picture URL. The email address is used to identify the account and is never shown publicly. Profile pictures are not displayed: avatars are generated from initials.",
      "We store what the student adds or approves: profile text, skills, projects, research items and links, plus any resume or project files they upload. Uploaded files are kept in private storage and are never linked publicly.",
      "To limit abuse, search, upload and AI requests are rate-limited using the visitor’s IP address (and, for signed-in actions, the account id).",
    ],
  ],
  [
    "AI processing",
    [
      "To draft a profile, the text of the student’s resume or project description is sent to Google’s Gemini API. Phone numbers, email addresses and street addresses are removed from the text before it is sent. Scanned PDFs and project images are sent as files because they have no text to clean. The AI only writes a draft; nothing is published until the student reviews, edits and publishes it.",
    ],
  ],
  ["Cookies", ["We set one session cookie when a student signs in. There are no advertising or analytics cookies."]],
  [
    "Deleting data",
    [
      "A signed-in student can use “Delete my account” on their dashboard. It permanently deletes their uploaded files, profile, drafts and account. A student can also unpublish or turn consent off at any time without deleting anything.",
    ],
  ],
];

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <p className="text-sm font-semibold text-spark">Buildemics Student Directory</p>
      <h1 className="mt-2 text-4xl font-bold sm:text-5xl">
        Privacy <span className="text-spark">policy.</span>
      </h1>
      <p className="mt-4 text-lg text-muted">
        This directory lists school students, so it is built to share only what each student chooses to share.
      </p>
      <div className="mt-10 flex flex-col gap-8">
        {sections.map(([title, paras]) => (
          <section key={title}>
            <h2 className="text-2xl font-bold">{title}</h2>
            <div className="mt-3 flex flex-col gap-3 leading-relaxed">
              {paras.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-12 text-sm text-muted">
        <Link href="/" className="text-spark hover:underline">
          ← Back to the directory
        </Link>
      </p>
    </article>
  );
}
