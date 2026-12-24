import { PrinciplesExplorer } from "@/components/principles/PrinciplesExplorer";
import { solutionsByPrinciple } from "@/lib/factsheet/generate";

// Saved for up to a week and rebuilt when content is published (lib/cache/public.ts). If the database is down, the last good page keeps being served.
export const revalidate = 604800;

export const metadata = {
  title: "The 13 Principles of Agroecology",
  description:
    "An interactive reference to the 13 HLPE principles of agroecology, organised by operational level, with practical levers and how each principle shows up in Indian landscapes.",
};

export default async function PrinciplesPage() {
  const solutions = await solutionsByPrinciple();
  return <PrinciplesExplorer solutions={solutions} />;
}
