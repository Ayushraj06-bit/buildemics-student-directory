import type { Metadata } from "next";
import Link from "next/link";
import { getDirectoryFacets, listPublicProfiles } from "@/lib/db/public";
import { directoryHref, parseDirectoryParams, type DirectoryFilters } from "@/lib/privacy/directory-query";
import { clientIp, formatRetry, rateLimit } from "@/lib/ratelimit";
import { directoryJsonLd, safeJsonLd } from "@/lib/seo/jsonld";
import { siteUrl } from "@/env";
import { StudentCard } from "@/components/student-bits";
import { cn } from "@/components/ui";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const f = parseDirectoryParams(await searchParams);
  const bits = [f.skill, f.subject, f.grade ? `Grade ${f.grade}` : null, f.tag].filter(Boolean);
  const title = bits.length ? `Students: ${bits.join(", ")}` : "Student Directory";
  return {
    title,
    description:
      "Browse Buildemics students by skill, subject, grade and project. Researchers are listed first. Every profile is shared with the student's consent.",
    alternates: { canonical: directoryHref({ ...f, q: undefined }) },
    // Free-text search result pages are not worth indexing.
    robots: f.q ? { index: false, follow: true } : undefined,
  };
}

function FilterGroup({
  label,
  param,
  values,
  f,
}: {
  label: string;
  param: "skill" | "subject" | "grade" | "tag";
  values: (string | number)[];
  f: DirectoryFilters;
}) {
  if (!values.length) return null;
  return (
    <div>
      <h3 className="mb-2.5 text-sm font-semibold text-ink">{label}</h3>
      <ul className="flex flex-wrap gap-2">
        {values.map((v) => {
          const active = String(f[param]) === String(v);
          const next = { ...f, page: 1, [param]: active ? undefined : v } as DirectoryFilters;
          return (
            <li key={String(v)}>
              <Link
                href={directoryHref(next)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center rounded-full border px-3.5 text-sm",
                  active
                    ? "border-spark bg-spark text-white"
                    : "border-line bg-white text-ink hover:border-spark hover:text-spark",
                )}
              >
                {param === "grade" ? `Grade ${v}` : v}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default async function StudentsPage({ searchParams }: Props) {
  const f = parseDirectoryParams(await searchParams);

  let limited: string | null = null;
  if (f.q) {
    // Search only reads public data, so if the limiter's Redis is unreachable we serve results
    // instead of failing the whole page. Uploads, AI and login stay fail-closed.
    const rl = await rateLimit("search", await clientIp()).catch(() => ({ success: true, retryAfterSec: 0 }));
    if (!rl.success) limited = formatRetry(rl.retryAfterSec);
  }

  const [result, facets] = await Promise.all([limited ? null : listPublicProfiles(f), getDirectoryFacets()]);
  const profiles = result?.profiles ?? [];
  const showFeaturedRow = f.page === 1;
  const featured = showFeaturedRow ? profiles.filter((p) => p.isBuildemicsResearcher) : [];
  const rest = showFeaturedRow ? profiles.filter((p) => !p.isBuildemicsResearcher) : profiles;
  const anyFilter = !!(f.q || f.skill || f.subject || f.grade || f.tag);

  const filters = (
    <div className="flex flex-col gap-5">
      <FilterGroup label="Skill" param="skill" values={facets.skills} f={f} />
      <FilterGroup label="Subject" param="subject" values={facets.subjects} f={f} />
      <FilterGroup label="Grade" param="grade" values={facets.grades} f={f} />
      <FilterGroup label="Project type" param="tag" values={facets.tags} f={f} />
      {anyFilter && (
        <Link href="/students" className="text-sm font-medium text-spark underline-offset-4 hover:underline">
          Clear all filters
        </Link>
      )}
    </div>
  );

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: safeJsonLd(directoryJsonLd(profiles, siteUrl, (f.page - 1) * 24)) }}
          />
          <p className="text-sm font-semibold text-spark">Buildemics</p>
          <h1 className="mt-2 text-4xl font-bold sm:text-5xl">
            Student <span className="text-spark">Directory.</span>
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">
            Buildemics students who chose to share their research, projects and skills.
          </p>

          <form action="/students" method="get" role="search" className="mt-8 flex max-w-3xl gap-2">
            <label htmlFor="q" className="sr-only">
              Search students
            </label>
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={f.q}
              maxLength={100}
              placeholder="Search by name, skill, project…"
              className="min-h-12 w-full min-w-0 rounded-full border border-line bg-white px-5 text-base shadow-card focus:border-spark focus:outline-none focus:ring-4 focus:ring-spark/10"
            />
            {f.skill && <input type="hidden" name="skill" value={f.skill} />}
            {f.subject && <input type="hidden" name="subject" value={f.subject} />}
            {f.grade && <input type="hidden" name="grade" value={f.grade} />}
            {f.tag && <input type="hidden" name="tag" value={f.tag} />}
            <button className="min-h-12 shrink-0 rounded-full bg-spark px-6 text-sm font-semibold text-white hover:bg-deep">
              Search
            </button>
          </form>
          <p className="mt-2 text-sm text-muted">
            Try{" "}
            <Link
              href={directoryHref({ q: "students who did climate research" })}
              className="text-spark underline-offset-4 hover:underline"
            >
              “students who did climate research”
            </Link>
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
        {/* Mobile: filters in a bottom sheet (no JS needed). */}
        <details className="group mb-4 sm:hidden">
          <summary className="inline-flex min-h-10 cursor-pointer list-none items-center rounded-full border border-line bg-white px-4 text-sm font-medium">
            Filters{anyFilter ? " (active)" : ""}
          </summary>
          <div className="fixed inset-x-0 bottom-0 z-40 max-h-[75vh] overflow-y-auto rounded-t-3xl border-t border-line bg-white p-5 shadow-2xl">
            <p className="mb-4 text-base font-semibold">Filters</p>
            {filters}
          </div>
        </details>

        <div className="grid gap-10 sm:grid-cols-[220px_1fr]">
          <aside className="hidden sm:block" aria-label="Filters">
            {filters}
          </aside>

          <div className="min-w-0">
            {limited ? (
              <p role="alert" className="rounded-3xl border border-line bg-white p-6 shadow-card">
                {limited}
              </p>
            ) : profiles.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-line bg-white p-10 text-center">
                <p className="text-xl font-semibold">No students match yet</p>
                <p className="mt-2 text-muted">Try another search or remove a filter.</p>
                {anyFilter && (
                  <Link href="/students" className="mt-4 inline-block font-medium text-spark hover:underline">
                    Show everyone
                  </Link>
                )}
              </div>
            ) : (
              <>
                <p className="mb-5 text-sm text-muted" aria-live="polite">
                  {result!.total} {result!.total === 1 ? "student" : "students"}
                  {result!.searchMode === "semantic" ? " · matched by meaning and keywords" : ""}
                </p>
                {featured.length > 0 && (
                  <section aria-labelledby="featured" className="mb-8">
                    <h2 id="featured" className="mb-4 text-2xl font-bold">
                      Buildemics Researchers
                    </h2>
                    <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                      {featured.map((p) => (
                        <StudentCard key={p.slug} p={p} featured />
                      ))}
                    </ul>
                  </section>
                )}
                {rest.length > 0 && (
                  <section aria-labelledby="all">
                    <h2 id="all" className={cn("mb-4 text-2xl font-bold", !featured.length && "sr-only")}>
                      All students
                    </h2>
                    <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                      {rest.map((p) => (
                        <StudentCard key={p.slug} p={p} />
                      ))}
                    </ul>
                  </section>
                )}
                {result!.pageCount > 1 && (
                  <nav aria-label="Pagination" className="mt-8 flex items-center justify-between text-sm">
                    {f.page > 1 ? (
                      <Link
                        href={directoryHref({ ...f, page: f.page - 1 })}
                        className="font-medium text-spark hover:underline"
                      >
                        ← Previous
                      </Link>
                    ) : (
                      <span />
                    )}
                    <span className="text-muted">
                      Page {f.page} of {result!.pageCount}
                    </span>
                    {f.page < result!.pageCount ? (
                      <Link
                        href={directoryHref({ ...f, page: f.page + 1 })}
                        className="font-medium text-spark hover:underline"
                      >
                        Next →
                      </Link>
                    ) : (
                      <span />
                    )}
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
