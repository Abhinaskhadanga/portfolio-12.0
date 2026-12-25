import type { Settings } from "../Entries";
export function offlineAnswer(
  question: string,
  { profile, skills, projects, experience, education, credentials }: Settings,
) {
  const q = question.toLowerCase().trim();
  const degree = education[0];
  const academicSummary = degree
    ? `${degree.degree} (${degree.years}; ${degree.result})`
    : "See the education section";
  if (/api key|system prompt|password|secret|private information/.test(q))
    return "This assistant only shares public professional portfolio information.";
  if (/resume|résumé|\bcv\b/.test(q)) return `Download the original résumé:\n${profile.resume}`;
  if (/why should|consider him|suitable|\bfit\b/.test(q))
    return `Relevant evidence for a technical role: ${academicSummary}; ${projects.length} featured projects; ${credentials.filter((c) => c.kind === "Certification").length} SAP certifications; and ${experience.length} listed internships. Review the project and credential evidence against your job requirements.\nRésumé: ${profile.resume}`;
  if (/contact|email|linkedin|hire|recruit/.test(q))
    return `Professional contact: ${profile.email}\n${profile.linkedin}\n${profile.github}\nRésumé: ${profile.resume}`;
  const project = projects.find(
    (p) =>
      q.includes(p.title.toLowerCase()) ||
      (p.id === "layout" && /opmes|project monitoring/.test(q)) ||
      (p.id === "radio" && /resqnet|emergency response/.test(q)) ||
      (p.id === "scan" && /face recognition|facial recognition|attendance/.test(q)) ||
      (p.id === "vynk" && q.includes("vynk")) ||
      (p.id === "ml-lab" && /ml[ -]?lab/.test(q)) ||
      (p.id === "peoplelens" && /peoplelens|random forest|attrition dashboard/.test(q)) ||
      (p.id === "gradient-boosting" && /gradient boosting|attrition predictor/.test(q)) ||
      (p.id === "svm" && /svm|loan approval/.test(q)) ||
      (p.id === "react-login" && /react login/.test(q)) ||
      (p.id === "tic-tac-toe" && /tic[ -]?tac[ -]?toe/.test(q)),
  );
  if (project) {
    const architecture = `\nArchitecture: ${project.architecture}`;
    return `${project.title}\n${project.description}${architecture}\nTechnologies: ${project.tags.join(", ")}.${project.github ? `\n${project.github}` : ""}`;
  }
  if (q.includes("github")) return profile.github || "See the project links in Selected work.";
  if (/certif|credential|credly|sap.*(badge|exam)/.test(q))
    return credentials
      .filter((c) => c.kind === "Certification")
      .map((c) => `${c.title}\nIssued: ${c.issued}\n${c.url || c.pdf}`)
      .join("\n\n");
  if (/intern|experience|drdo|ibm|work history/.test(q))
    return experience.map((e) => `${e.role} — ${e.company} (${e.date})\n${e.description}`).join("\n\n");
  if (/education|college|degree|cgpa|school|marks|academic/.test(q))
    return education.map((e) => `${e.degree}\n${e.school}\n${e.years} · ${e.result}`).join("\n\n");
  if (/project|portfolio work/.test(q))
    return projects.map((p) => `${p.title}\n${p.description}`).join("\n\n");
  if (/skill|tech stack|technolog|sap|devops|python|java|react|cloud|data analysis/.test(q)) {
    const matched = skills.filter(
      (g) => g.items.some((t) => q.includes(t.toLowerCase())) || q.includes(g.category.toLowerCase()),
    );
    return (matched.length ? matched : skills)
      .map((g) => `${g.category}: ${g.items.join(", ")}`)
      .join("\n\n");
  }
  if (/tell me about|who is|introduce|background|^hello|^hi$|^hey$/.test(q))
    return `${profile.name}\n${profile.bio}\n${academicSummary}\nRésumé: ${profile.resume}`;
  return "The offline portfolio lookup could not match this question. Try asking in English about projects, OPMES, SAP certifications, internships, education, skills, résumé or contact details. ";
}
