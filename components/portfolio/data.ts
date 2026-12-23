// Compatibility exports for tools that consume the bundled, pre-publication data.
// Live React components obtain the published version from useFeed().
import defaults from "@/content/defaults.json";
export const { profile, skills, experience, education, training: devopsTraining } = defaults;
export const aboutParagraphs = profile.about.split("\n\n");
export type ProjectIcon = "radio" | "layout" | "scan";
export const projects = defaults.projects.map((p) => ({ ...p, icon: p.id as ProjectIcon }));
export const architectureFlows = Object.fromEntries(projects.map((p) => [p.id, p.steps]));
export const certifications = [
  { title: "Back-End Developer – ABAP Cloud", issuer: "SAP", kind: "SAP Certified" },
  { title: "SAP Fiori Application Developer", issuer: "SAP", kind: "SAP Certified" },
  {
    title: "Business Process Integration with SAP S/4HANA",
    issuer: "SAP",
    kind: "SAP Certified Associate",
  },
  {
    title: "Positioning SAP Business Technology Platform as Part of SAP Business Suite",
    issuer: "SAP",
    kind: "SAP Certified",
  },
  { title: "Data Analytics", issuer: "IBM SkillBuild", kind: "Internship / Training" },
  { title: "Data Visualization", issuer: "Infosys Springboard 6.0", kind: "Program" },
  {
    title: "Artificial Intelligence and Machine Learning",
    issuer: "CTTC Bhubaneswar",
    kind: "Training",
  },
  { title: "Web Development", issuer: "CodSoft", kind: "Training / Internship" },
];

export { recruiterPaths } from "./catalog";
