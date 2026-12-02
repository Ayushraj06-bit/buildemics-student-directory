import Link from "next/link";
import { listPublicProfiles } from "@/lib/db/public";
import { StudentCard } from "@/components/student-bits";

// Consent-gated data: render per request so a withdrawn profile disappears at once.
export const dynamic = "force-dynamic";

const steps = [
  ["Consent first", "Profiles are private by default. Students opt in, and can opt out in one click."],
  [
    "AI-drafted, student-approved",
    "Upload a resume or projects. AI drafts a profile; nothing goes live until the student reviews it.",
  ],
  ["Readable by AI search", "Every profile is server-rendered with structured data so AI assistants can cite it."],
] as const;

export default async function Home() {
  const { profiles, total } = await listPublicProfiles({ page: 1 }).catch(() => ({ profiles: [], total: 0 }));
  const featured = profiles.filter((p) => p.isBuildemicsResearcher).slice(0, 3);

  return (
    <>
      <section className="border-b border-line bg-[radial-gradient(ellipse_at_top_right,var(--color-lavender),#fff_65%)]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="inline-flex rounded-full border border-line/70 bg-white px-3.5 py-1.5 text-sm font-semibold text-spark shadow-card">
            Consent-first · Grades 6 to 12
          </p>
          <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-[1.05] text-ink sm:text-6xl">
            Meet the students doing <span className="text-spark">real research.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
            Browse the research, projects and skills of Buildemics students. Every profile is public only because its
            student chose to share it.
          </p>

          <form action="/students" method="get" role="search" className="mt-8 flex max-w-xl gap-2">
            <label htmlFor="home-q" className="sr-only">
              Search students
            </label>
            <input
              id="home-q"
              name="q"
              type="search"
              maxLength={100}
              placeholder="Try “climate research” or “Python”"
              className="min-h-12 w-full min-w-0 rounded-full border border-line bg-white px-5 text-base shadow-card focus:border-spark focus:outline-none focus:ring-4 focus:ring-spark/10"
            />
            <button className="min-h-12 shrink-0 rounded-full bg-spark px-6 text-sm font-semibold text-white hover:bg-deep">
              Search
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/students"
              className="rounded-full border border-spark/40 bg-white px-5 py-2.5 text-sm font-semibold text-spark hover:border-spark hover:bg-lavender"
            >
              Browse all {total > 0 ? `${total} ` : ""}students
            </Link>
            <Link href="/dashboard" className="px-2 py-2.5 text-sm font-semibold text-ink hover:text-spark">
              Create my profile →
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:py-20" aria-labelledby="featured-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-spark">Featured first</p>
            <h2 id="featured-heading" className="mt-2 text-3xl font-bold sm:text-5xl">
              Buildemics <span className="text-spark">Researchers.</span>
            </h2>
            <p className="mt-3 max-w-xl text-muted">
              Students who completed a Buildemics research programme with a PhD mentor.
            </p>
          </div>
          <Link href="/students" className="text-sm font-semibold text-spark underline-offset-4 hover:underline">
            See everyone →
          </Link>
        </div>
        {featured.length ? (
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => (
              <StudentCard key={p.slug} p={p} featured />
            ))}
          </ul>
        ) : (
          <p className="mt-10 text-muted">Featured researchers will appear here.</p>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20" aria-labelledby="how-heading">
        <p className="text-sm font-semibold text-spark">How it works</p>
        <h2 id="how-heading" className="mt-2 text-3xl font-bold sm:text-5xl">
          Private by default. <span className="text-spark">Public by choice.</span>
        </h2>
        <ol className="mt-10 grid gap-5 sm:grid-cols-3">
          {steps.map(([t, d], i) => (
            <li key={t} className="rounded-3xl border border-line/70 bg-white p-6 shadow-card">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lavender text-sm font-bold text-spark">
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
