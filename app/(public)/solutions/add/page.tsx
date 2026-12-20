import { SolutionForm } from "@/components/solutions/SolutionForm";
import { CATEGORIES } from "@/lib/data/categories";
import { PRINCIPLES } from "@/lib/data/principles";
import { STATE_OPTIONS } from "@/lib/solutions/states";

export const metadata = {
  title: "Add a solution to the Solutions Atlas",
  description: "Share an agroecology solution from your work: what it is, where it runs, what it has achieved, with your sources and photos.",
};

export default function AddSolutionPage() {
  return (
    <main className="mx-auto w-full max-w-[860px] px-5 sm:px-8 pt-10 pb-24">
      <p className="eyebrow">Solutions Atlas</p>
      <h1 className="font-sans font-semibold text-[clamp(30px,4vw,44px)] tracking-[-0.03em] leading-[1.08] text-ink mt-3">
        Add a solution
      </h1>
      <p className="text-[17px] text-ink-soft leading-[1.55] mt-4 max-w-[60ch]">
        Tell us about a programme or practice that is working. Share a link or report that backs it up and we will
        check what you say against it. If you have no link, we will look for public sources ourselves. An editor
        reads every submission before anything is shown.
      </p>
      <SolutionForm
        themes={CATEGORIES.map((c) => ({ slug: c.slug, name: c.name }))}
        principles={PRINCIPLES.map((p) => ({ slug: p.slug, title: p.title }))}
        states={STATE_OPTIONS}
      />
    </main>
  );
}
