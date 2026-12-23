import type { Settings } from "../Entries";
export function searchPortfolio(query: string, { profile, projects, skills, credentials }: Settings) {
  const portfolioIndex = [
    ...[
      ["Home", "home"],
      ["About", "about"],
      ["Achievements", "achievements"],
      ["Skills", "skills"],
      ["Projects", "projects"],
      ["Experience", "experience"],
      ["Certifications", "certifications"],
      ["Contact", "contact"],
    ].map(([title, id]) => ({ title: title ?? "", kind: "Section", href: `#${id}`, terms: "" })),
    {
      title: "Intelligent Digital Twin",
      kind: "Workspace",
      href: "#digital-twin",
      terms: "OS ML Python SAP SQL labs job match interview timeline blog terminal",
    },
    ...projects.map((p) => ({
      title: p.title,
      kind: "Project",
      href: `#project-${p.id}`,
      terms: p.tags.join(" "),
    })),
    ...skills.map((g, i) => ({
      title: g.category,
      kind: "Skills",
      href: `#skill-group-${i}`,
      terms: g.items.join(" "),
    })),
    ...credentials.map((c) => ({
      title: c.title,
      kind: c.kind,
      href: `#credential-${c.id}`,
      terms: c.desc,
    })),
    { title: "Download résumé", kind: "PDF", href: profile.resume, terms: "resume cv" },
    { title: "GitHub profile", kind: "External", href: profile.github, terms: "" },
    { title: "LinkedIn profile", kind: "External", href: profile.linkedin, terms: "" },
  ];
  return portfolioIndex
    .filter(
      (item) =>
        item.href &&
        [item.title, item.kind, item.terms].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
    )
    .slice(0, 20);
}
export const enquiryTopics = [
  "Job opportunity",
  "Project collaboration",
  "SAP / technical discussion",
  "Other enquiry",
];
export function emailDraft(name: string, topic: string, message: string, profile: Settings["profile"]) {
  return `mailto:${profile.email}?subject=${encodeURIComponent(topic + " — portfolio enquiry")}&body=${encodeURIComponent("Hello " + profile.name.split(" ")[0] + ",\n\n" + message + "\n\nRegards,\n" + name)}`;
}
export function stepIndex(current: number, direction: number, length: number) {
  return length > 0 ? (current + direction + length) % length : 0;
}
