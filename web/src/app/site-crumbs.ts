export type Crumb = { name: string; href: string; linked: boolean };

/** Levels above a page. The page itself is the heading, so it is not listed here. */
const LEVEL_NAMES: Record<string, string> = {
  "/order": "Order now",
  "/quote": "Request a quote",
  "/p": "Proposal",
  "/signed-out": "Signed out",
};

const LINKED_LEVELS = new Set(["/order", "/quote", "/signed-out"]);

export function crumbSteps(pathname: string): Crumb[] | null {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return null;
  const steps: Crumb[] = [{ name: "Home", href: "/", linked: true }];
  for (let depth = 1; depth < segments.length; depth += 1) {
    const href = `/${segments.slice(0, depth).join("/")}`;
    const name = LEVEL_NAMES[href];
    if (!name) return null;
    steps.push({ name, href, linked: LINKED_LEVELS.has(href) });
  }
  return steps;
}
