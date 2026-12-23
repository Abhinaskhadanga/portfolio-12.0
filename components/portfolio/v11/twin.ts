// @ts-nocheck -- preserved source numerical algorithms and content
import type { Point } from "./labMath";
export type EvidenceRecord = {
  id: string;
  title: string;
  text: string;
  url: string;
  issuer?: string;
};
const tokenize = (s) =>
  String(s)
    .toLowerCase()
    .match(/[\p{L}\p{N}+#.]+/gu) || [];
const stop = new Set(
  "a an the is are of for to and in on about what who how tell me his he can does with please".split(
    " ",
  ),
);
export function retrieve(
  q: string,
  docs: EvidenceRecord[],
  n = 5,
): (EvidenceRecord & { score: number })[] {
  const terms = [...new Set(tokenize(q).filter((t) => !stop.has(t)))];
  return docs
    .map((doc) => {
      const words = new Set(tokenize(doc.title + " " + doc.text));
      return { ...doc, score: terms.reduce((s, t) => s + (words.has(t) ? 1 : 0), 0) };
    })
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, n);
}
export function resumeText(profile, education, experience, projects, skills) {
  return [
    profile.name,
    profile.role,
    profile.email,
    profile.github,
    profile.linkedin,
    "SUMMARY",
    profile.bio,
    "EDUCATION",
    ...education.map((e) => `${e.degree} | ${e.school} | ${e.years} · ${e.result}`),
    "EXPERIENCE",
    ...experience.map((e) => `${e.role} | ${e.company} | ${e.date}\n${e.description}`),
    "PROJECTS",
    ...projects.map((p) => `${p.title}\n${p.description}`),
    "SKILLS",
    ...skills.map((g) => `${g.category}: ${g.items.join(", ")}`),
  ].join("\n");
}
export function gradientFit(points: Point[], rate = 0.01, steps = 50) {
  let w = 0,
    b = 0;
  const loss = [];
  for (let i = 0; i < steps; i++) {
    let dw = 0,
      db = 0,
      mse = 0;
    for (const [x, y] of points) {
      const e = w * x + b - y;
      dw += 2 * e * x;
      db += 2 * e;
      mse += e * e;
    }
    loss.push(mse / points.length);
    w -= (rate * dw) / points.length;
    b -= (rate * db) / points.length;
  }
  return { w, b, loss };
}
export function pca2(points: Point[]): {
  mean: Point;
  v: Point;
  ratio: number;
  projection: number[];
} {
  const n = points.length,
    mx = points.reduce((s, p) => s + p[0], 0) / n,
    my = points.reduce((s, p) => s + p[1], 0) / n;
  let a = 0,
    b = 0,
    c = 0;
  for (const [x, y] of points) {
    a += (x - mx) ** 2 / n;
    b += ((x - mx) * (y - my)) / n;
    c += (y - my) ** 2 / n;
  }
  const theta = 0.5 * Math.atan2(2 * b, a - c),
    v = [Math.cos(theta), Math.sin(theta)],
    lambda = (a + c + Math.hypot(a - c, 2 * b)) / 2;
  return {
    mean: [mx, my],
    v,
    ratio: a + c ? lambda / (a + c) : 0,
    projection: points.map(([x, y]) => (x - mx) * v[0] + (y - my) * v[1]),
  };
}
export function svm(points: Point[], epochs = 80) {
  let w = [0, 0],
    b = 0;
  for (let i = 0; i < epochs; i++)
    for (const [x, y] of points) {
      const a = x / 10,
        c = y / 10,
        label = y >= 5 ? 1 : -1,
        margin = label * (w[0] * a + w[1] * c + b);
      w = w.map((v, j) => v - 0.04 * (0.02 * v - (margin < 1 ? label * [a, c][j] : 0)));
      if (margin < 1) b += 0.04 * label;
    }
  return {
    w,
    b,
    accuracy:
      points.filter(([x, y]) => (w[0] * x) / 10 + (w[1] * y) / 10 + b >= 0 === y >= 5).length /
      points.length,
  };
}
export function forest(points: Point[], count = 9) {
  let seed = 42;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const trees = Array.from({ length: count }, () => {
    const bag = points.map(() => points[Math.floor(rand() * points.length)]),
      axis = rand() < 0.5 ? 0 : 1;
    let best = { error: Infinity };
    for (let t = 1; t < 10; t++) {
      const groups = [bag.filter((p) => p[axis] <= t), bag.filter((p) => p[axis] > t)],
        labels = groups.map((g) => (g.filter((p) => p[1] >= 5).length >= g.length / 2 ? 1 : 0)),
        error = groups.reduce(
          (s, g, i) => s + g.filter((p) => Number(p[1] >= 5) !== labels[i]).length,
          0,
        );
      if (error < best.error) best = { axis, t, labels, error };
    }
    return best;
  });
  const predict = (p) =>
    Number(trees.reduce((s, t) => s + t.labels[p[t.axis] <= t.t ? 0 : 1], 0) >= count / 2);
  return {
    trees,
    accuracy: points.filter((p) => predict(p) === Number(p[1] >= 5)).length / points.length,
  };
}

