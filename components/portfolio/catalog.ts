// Fixed navigation categories. All editable records come from the published feed.
export const recruiterPaths = [
  {
    name: "Data science & ML",
    skills: ["Python", "SQL", "scikit-learn", "Streamlit"],
    evidence: "ML Lab compares regression models on the same held-out points. PeopleLens explores the cost of missed predictions.",
    href: "#project-ml-lab",
  },
  {
    name: "Full-stack",
    skills: ["React.js", "Spring Boot", "JWT", "MySQL"],
    evidence: "OPMES — secure project monitoring and evaluation.",
    href: "#project-layout",
  },
  {
    name: "SAP",
    skills: ["ABAP Cloud", "RAP", "CDS Views", "SAP Fiori"],
    evidence: "SAP certifications and ABAP learning credentials.",
    href: "#certifications",
  },
  {
    name: "DevOps",
    skills: ["AWS", "Docker", "Kubernetes", "GitHub Actions"],
    evidence: "Structured cloud and delivery engineering training.",
    href: "#experience",
  },
  {
    name: "Data & CV",
    skills: ["Python", "OpenCV", "Data Analysis", "Data Visualization"],
    evidence: "DRDO computer vision internship and IBM SkillBuild analytics.",
    href: "#experience",
  },
];
export type CredentialKind = "All" | "Certification" | "Course completion" | "Participation";
export const credentialKinds: CredentialKind[] = [
  "All",
  "Certification",
  "Course completion",
  "Participation",
];
