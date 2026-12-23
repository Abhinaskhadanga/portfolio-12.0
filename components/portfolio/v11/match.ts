// @ts-nocheck -- preserved source numerical algorithms and content
const aliases = {
  "React.js": ["react", "reactjs", "react.js"],
  "SAP ABAP": ["abap", "sap abap"],
  "SAP ABAP Cloud": ["abap cloud", "sap abap cloud"],
  "ABAP Cloud": ["abap cloud"],
  "REST APIs": ["rest api", "rest apis", "restful"],
  JavaScript: ["javascript", "js"],
  "C++": ["c++"],
  "Bash / Shell": ["bash", "shell scripting"],
  "Machine Learning": ["machine learning", "ml"],
};
export function matchSkills(
  description: string,
  groups: { items: string[] }[],
  projects: { title: string; tags: string[] }[],
): { matched: string[]; evidence: { title: string; skills: string[] }[] } {
  const text = description.toLowerCase();
  const has = (term) => {
    const escaped = term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^a-z0-9])" + escaped + "(?=$|[^a-z0-9])", "i").test(text);
  };
  const listed = [...new Set(groups.flatMap((g) => g.items))];
  const matched = listed.filter((s) => (aliases[s] || [s]).some(has));
  const evidence = projects
    .map((p) => ({ title: p.title, skills: p.tags.filter((t) => matched.includes(t)) }))
    .filter((p) => p.skills.length)
    .sort((a, b) => b.skills.length - a.skills.length);
  return { matched, evidence };
}

