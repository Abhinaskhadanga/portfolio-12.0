import { Button } from "@/components/portfolio/Button";
import { useState, useMemo } from "react";
import { samplePoints, regression, kmeans, stump } from "./labMath";
import type { Point } from "./labMath";
type Milestone = { name: string; status: string; score: number | null };
const colors = ["var(--chart-4)", "var(--chart-2)", "var(--chart-1)", "var(--chart-3)"];
function ML() {
  const [mode, setMode] = useState("Regression"),
    [points, setPoints] = useState<Point[]>(samplePoints),
    [k, setK] = useState(3),
    [iterations, setIterations] = useState(3),
    [threshold, setThreshold] = useState(5);
  const r = useMemo(() => regression(points), [points]),
    c = useMemo(() => kmeans(points, k, iterations), [points, k, iterations]),
    t = stump(points, threshold);
  const X = (x: number) => 30 + x * 27,
    Y = (y: number) => 240 - y * 21;
  return (
    <>
      <p>Real browser-side calculations on synthetic data. Click the plot to add a point.</p>
      <div className="tabs">
        {["Regression", "K-means", "Decision stump"].map((m) => (
          <Button variant="ghost" key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
            {m}
          </Button>
        ))}
      </div>
      {mode === "K-means" && (
        <>
          <label>
            Clusters: {k}
            <input type="range" min="2" max="4" value={k} onChange={(e) => setK(+e.target.value)} />
          </label>
          <label>
            Iterations: {iterations}
            <input
              type="range"
              min="1"
              max="12"
              value={iterations}
              onChange={(e) => setIterations(+e.target.value)}
            />
          </label>
        </>
      )}
      {mode === "Decision stump" && (
        <label>
          Split x = {threshold}
          <input
            type="range"
            min="1"
            max="9"
            step="0.5"
            value={threshold}
            onChange={(e) => setThreshold(+e.target.value)}
          />
        </label>
      )}
      <svg
        viewBox="0 0 330 265"
        className="v10-plot"
        role="img"
        aria-label="Scatter plot of sample data"
        onClick={(e) => {
          const svg = e.currentTarget,
            p = svg.createSVGPoint();
          p.x = e.clientX;
          p.y = e.clientY;
          const q = p.matrixTransform(svg.getScreenCTM()?.inverse() ?? new DOMMatrix());
          if (points.length < 150 && q.x >= 30 && q.x <= 300 && q.y >= 30 && q.y <= 240)
            setPoints((old) => [...old, [(q.x - 30) / 27, (240 - q.y) / 21]]);
        }}
      >
        {Array.from({ length: 11 }, (_, i) => (
          <g key={i}>
            <path d={`M${X(i)} 30V240 M30 ${Y(i)}H300`} stroke="currentColor" opacity=".12" />
            <text x={X(i)} y="255" fontSize="8" fill="currentColor" textAnchor="middle">
              {i}
            </text>
          </g>
        ))}
        {mode === "Regression" && (
          <line
            x1={X(0)}
            y1={Y(r.intercept)}
            x2={X(10)}
            y2={Y(r.slope * 10 + r.intercept)}
            stroke="var(--p-accent)"
            strokeWidth="2"
          />
        )}
        {mode === "Decision stump" && (
          <line
            x1={X(threshold)}
            x2={X(threshold)}
            y1="30"
            y2="240"
            stroke="var(--p-accent)"
            strokeDasharray="5 4"
          />
        )}
        {points.map(([x, y], i) => (
          <circle
            key={i}
            cx={X(x)}
            cy={Y(y)}
            r="4"
            fill={
              mode === "K-means"
                ? colors[c.labels[i] ?? 0]
                : mode === "Decision stump"
                  ? colors[y >= 5 ? 1 : 0]
                  : "var(--chart-2)"
            }
          />
        ))}
        {mode === "K-means" &&
          c.centers.map(([x, y], i) => (
            <g key={i} stroke={colors[i]} strokeWidth="3">
              <path d={`M${X(x) - 7} ${Y(y) - 7}l14 14m0 -14l-14 14`} />
            </g>
          ))}
      </svg>
      <p aria-live="polite">
        {mode === "Regression"
          ? `y = ${r.slope.toFixed(3)}x + ${r.intercept.toFixed(3)} · MSE ${r.mse.toFixed(3)}`
          : mode === "K-means"
            ? `Inertia ${c.inertia.toFixed(3)} · ${k} clusters`
            : `Weighted Gini ${t.weighted.toFixed(3)} · Gini gain ${t.gain.toFixed(3)} · Left ${t.left} / Right ${t.right}`}
      </p>
      <Button
        variant="ghost"
        className="pill"
        disabled={points.length >= 150}
        onClick={() => setPoints((old) => [...old, [3, 8]])}
      >
        Plot sample point
      </Button>{" "}
      <Button variant="ghost" className="pill" onClick={() => setPoints(samplePoints)}>
        Reset dataset
      </Button>
    </>
  );
}
const sapSteps: [string, string, string][] = [
  [
    "CDS entity",
    "define view entity ZI_Travel as select from /DMO/TRAVEL {\n key travel_id as TravelId,\n agency_id as AgencyId\n}",
    "Describe the data model.",
  ],
  [
    "Behavior",
    "managed implementation in class zbp_i_travel unique;\ndefine behavior for ZI_Travel {\n create; update; delete;\n}",
    "Define allowed business operations (schematic).",
  ],
  [
    "Service",
    "define service ZUI_TRAVEL {\n expose ZI_Travel as Travel;\n}",
    "Expose an entity through a service binding.",
  ],
];
function SAP() {
  const [step, setStep] = useState(0),
    [rows, setRows] = useState([
      { id: 1, agency: "A100", status: "Open" },
      { id: 2, agency: "A200", status: "Open" },
    ]),
    [agency, setAgency] = useState("");
  return (
    <>
      <p>Educational RAP/Fiori mock-up. No SAP system or ABAP compiler is connected.</p>
      <div className="tabs">
        {sapSteps.map(([title], i) => (
          <Button variant="ghost" key={title} aria-pressed={step === i} onClick={() => setStep(i)}>
            {title}
          </Button>
        ))}
      </div>
      <pre>{sapSteps[step]?.[1]}</pre>
      <p>{sapSteps[step]?.[2]}</p>
      <h4>Fiori-style travel table · sample data</h4>
      <div className="v10-table">
        <table>
          <thead>
            <tr>
              <th>Travel</th>
              <th>Agency</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td>
                <td>{r.agency}</td>
                <td>{r.status}</td>
                <td>
                  <Button
                    variant="ghost"
                    className="pill"
                    onClick={() =>
                      setRows((old) =>
                        old.map((x) =>
                          x.id === r.id
                            ? { ...x, status: x.status === "Open" ? "Accepted" : "Open" }
                            : x,
                        ),
                      )
                    }
                  >
                    Toggle
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form
        className="v10-inline"
        onSubmit={(e) => {
          e.preventDefault();
          if (agency.trim()) {
            setRows((old) => [
              ...old,
              {
                id: Math.max(0, ...old.map((x) => x.id)) + 1,
                agency: agency.trim(),
                status: "Open",
              },
            ]);
            setAgency("");
          }
        }}
      >
        <input
          aria-label="Simulated agency ID"
          placeholder="Agency ID"
          maxLength={20}
          value={agency}
          onChange={(e) => setAgency(e.target.value)}
        />
        <Button variant="ghost" className="pill" disabled={rows.length >= 30}>
          Simulate a trip
        </Button>
      </form>
      <Button
        variant="ghost"
        className="pill"
        onClick={() =>
          setRows([
            { id: 1, agency: "A100", status: "Open" },
            { id: 2, agency: "A200", status: "Open" },
          ])
        }
      >
        Reset mock data
      </Button>
    </>
  );
}
function OPMES() {
  const [role, setRole] = useState("Student"),
    [tasks, setTasks] = useState<Milestone[]>([
      { name: "Requirements", status: "Pending", score: null },
      { name: "Prototype", status: "Pending", score: null },
    ]),
    [scores, setScores] = useState<Record<number, string>>({});
  return (
    <>
      <p>
        In-memory workflow simulation with fictional milestones. Role switches are not production
        authentication.
      </p>
      <div className="tabs">
        {["Student", "Supervisor", "Evaluator", "Admin"].map((r) => (
          <Button variant="ghost" key={r} aria-pressed={role === r} onClick={() => setRole(r)}>
            {r}
          </Button>
        ))}
      </div>
      {tasks.map((t, i) => (
        <article className="v10-mini" key={t.name}>
          <strong>{t.name}</strong>
          <p>
            {t.status}
            {t.score !== null ? ` · Score ${t.score}/100` : ""}
          </p>
          {role === "Student" && t.status === "Pending" && (
            <Button
              variant="ghost"
              className="pill"
              onClick={() =>
                setTasks((old) => old.map((x, j) => (i === j ? { ...x, status: "Submitted" } : x)))
              }
            >
              Submit milestone
            </Button>
          )}
          {role === "Supervisor" && t.status === "Submitted" && (
            <Button
              variant="ghost"
              className="pill"
              onClick={() =>
                setTasks((old) => old.map((x, j) => (i === j ? { ...x, status: "Approved" } : x)))
              }
            >
              Approve milestone
            </Button>
          )}
          {role === "Evaluator" && t.status === "Approved" && (
            <>
              <label>
                Score (0–100)
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={scores[i] ?? 80}
                  onChange={(e) => setScores((old) => ({ ...old, [i]: e.target.value }))}
                />
              </label>
              <Button
                variant="ghost"
                className="pill"
                onClick={() =>
                  setTasks((old) =>
                    old.map((x, j) =>
                      i === j
                        ? {
                            ...x,
                            status: "Evaluated",
                            score: Math.min(100, Math.max(0, Number(scores[i] ?? 80))),
                          }
                        : x,
                    ),
                  )
                }
              >
                Publish score
              </Button>
            </>
          )}
        </article>
      ))}
      {role === "Admin" && (
        <p>
          {tasks.filter((x) => x.status === "Evaluated").length} of {tasks.length} milestones
          evaluated.
        </p>
      )}
      <Button
        variant="ghost"
        className="pill"
        onClick={() => {
          setTasks([
            { name: "Requirements", status: "Pending", score: null },
            { name: "Prototype", status: "Pending", score: null },
          ]);
          setScores({});
        }}
      >
        Reset simulation
      </Button>
    </>
  );
}
export default function EngineeringLab() {
  const [tab, setTab] = useState("Machine Learning");
  return (
    <div className="v10-card">
      <p className="label">Engineering playground / interactive</p>
      <h3>Learn by doing.</h3>
      <div className="tabs">
        {["Machine Learning", "SAP RAP", "OPMES"].map((t) => (
          <Button variant="ghost" key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </Button>
        ))}
      </div>
      {tab === "Machine Learning" ? <ML /> : tab === "SAP RAP" ? <SAP /> : <OPMES />}
    </div>
  );
}

