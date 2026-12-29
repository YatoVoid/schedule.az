export type ScrollGoal = "results" | "top";

let pending: ScrollGoal | null = null;

export function scrollToGoal(goal: ScrollGoal) {
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  if (goal === "top") window.scrollTo({ top: 0, behavior });
  else document.getElementById("results")?.scrollIntoView({ behavior });
}

// Scrolls now if the URL won't change, otherwise once the new content is in.
export function requestScroll(goal: ScrollGoal, query: string) {
  const current = new URLSearchParams(window.location.search).toString();
  if (window.location.pathname === "/" && current === new URLSearchParams(query).toString()) scrollToGoal(goal);
  else pending = goal;
}

export function takePendingScroll() {
  const goal = pending;
  pending = null;
  return goal;
}
