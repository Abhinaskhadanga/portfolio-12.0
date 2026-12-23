import defaults from "@/content/defaults.json";
// Keep the original case study lookup available to existing consumers.
export const cases = Object.fromEntries(
  defaults.projects.map(({ id, goal, architecture, features, focus }) => [
    id,
    { goal, architecture, features, focus },
  ]),
);
