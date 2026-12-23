import { profile, skills, projects, experience, education, certifications, aboutParagraphs, devopsTraining } from "./data";
import { credentials } from "./credentials";
import { cases } from "./caseStudies";
import { skillDetails } from "./skillDetails";

export const knowledge = JSON.stringify({ profile, skills, projects, experience, education, training: certifications.filter(c => c.issuer !== "SAP"), aboutParagraphs, devopsTraining, credentials, cases, skillDetails });
export const assistantLinks = new Set([profile.github, profile.linkedin, profile.resume, ...projects.flatMap(p => [p.github, p.demo]), ...credentials.flatMap(c => [c.url, c.pdf])].filter((url): url is string => Boolean(url)));
