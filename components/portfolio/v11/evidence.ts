import type { Settings } from "../../Entries";
export function evidence({ profile, education, experience, projects, skills, credentials }: Settings) {
  return [
    { id: "profile", title: "Professional profile", text: profile.bio, url: "#about" },
    ...education.map((e, i) => ({
      id: "education-" + i,
      title: e.degree,
      text: `${e.school} ${e.years} · ${e.result}`,
      url: "#about",
    })),
    ...experience.map((e, i) => ({
      id: "experience-" + i,
      title: e.role + " — " + e.company,
      text: e.date + " " + e.description,
      url: "#experience",
    })),
    ...projects.map((p) => ({
      id: "project-" + p.id,
      title: p.title,
      text: p.description + " " + p.tags.join(" "),
      url: "#project-" + p.id,
    })),
    ...skills.map((g, i) => ({
      id: "skills-" + i,
      title: g.category,
      text: g.items.join(", "),
      url: "#skills",
    })),
    ...credentials.map((c) => ({
      id: c.id,
      title: c.title,
      text: c.desc + " Issued " + c.issued + (c.expires ? " Expires " + c.expires : ""),
      url: c.pdf,
      issuer: c.url,
    })),
  ];
}
