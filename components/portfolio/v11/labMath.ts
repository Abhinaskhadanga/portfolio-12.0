// @ts-nocheck -- preserved source numerical algorithms and content
export type Point = [number, number];
export const samplePoints: Point[] = [
  [1, 2],
  [2, 3],
  [3, 2],
  [4, 5],
  [5, 4],
  [6, 7],
  [7, 6],
  [8, 8],
  [9, 7],
  [10, 9],
];
export function regression(points: Point[]) {
  const n = points.length;
  if (!n) return { slope: 0, intercept: 0, mse: 0 };
  const mx = points.reduce((s, p) => s + p[0], 0) / n,
    my = points.reduce((s, p) => s + p[1], 0) / n;
  const den = points.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  const slope = den ? points.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / den : 0,
    intercept = my - slope * mx;
  return {
    slope,
    intercept,
    mse: points.reduce((s, p) => s + (p[1] - slope * p[0] - intercept) ** 2, 0) / n,
  };
}
export function kmeans(
  points: Point[],
  k: number,
  iterations: number,
): { centers: Point[]; labels: number[]; inertia: number } {
  if (!points.length) return { centers: [], labels: [], inertia: 0 };
  k = Math.max(1, Math.min(k, points.length));
  let centers = Array.from({ length: k }, (_, i) => [
    ...points[Math.floor((i * points.length) / k)],
  ]);
  const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const assign = () =>
    points.map((p) =>
      centers.reduce((best, c, i) => (dist(p, c) < dist(p, centers[best]) ? i : best), 0),
    );
  for (let t = 0; t < iterations; t++) {
    const labels = assign();
    centers = centers.map((c, i) => {
      const group = points.filter((p, j) => labels[j] === i);
      return group.length
        ? [
            group.reduce((s, p) => s + p[0], 0) / group.length,
            group.reduce((s, p) => s + p[1], 0) / group.length,
          ]
        : c;
    });
  }
  const labels = assign();
  return {
    centers,
    labels,
    inertia: points.reduce((s, p, i) => s + dist(p, centers[labels[i]]), 0),
  };
}
export function gini(labels: boolean[]) {
  if (!labels.length) return 0;
  const p = labels.filter(Boolean).length / labels.length;
  return 2 * p * (1 - p);
}
export function stump(points: Point[], threshold: number) {
  const left = points.filter((p) => p[0] <= threshold),
    right = points.filter((p) => p[0] > threshold);
  const label = (p) => p[1] >= 5;
  const weighted = points.length
    ? (left.length * gini(left.map(label)) + right.length * gini(right.map(label))) / points.length
    : 0;
  return {
    weighted,
    gain: gini(points.map(label)) - weighted,
    left: left.length,
    right: right.length,
  };
}

