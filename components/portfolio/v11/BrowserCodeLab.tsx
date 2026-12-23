import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/portfolio/Button";
export function BrowserCodeLab({ mode }: { mode: "Python" | "SQL" }) {
  const sql = mode === "SQL";
  const [code, setCode] = useState(
      sql
        ? "SELECT s.name, p.title, s.score FROM students s JOIN projects p ON s.id=p.student_id ORDER BY s.score DESC;"
        : "for n in range(1, 6):\n    print(n, n*n)",
    ),
    [out, setOut] = useState(""),
    [busy, setBusy] = useState(false);

  const frame=useRef<HTMLIFrameElement>(null);
  const [runId,setRunId]=useState(0);
  const sandbox=`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob: https://cdn.jsdelivr.net; worker-src blob:; connect-src https://cdn.jsdelivr.net"><script>
    const w=new Worker(URL.createObjectURL(new Blob([${JSON.stringify(runtime)}],{type:"text/javascript"})));
    w.onmessage=e=>parent.postMessage({result:String(e.data.output).slice(0,12000)},"*");
    w.onerror=()=>parent.postMessage({result:"Runtime unavailable. Check your connection."},"*");
    onmessage=e=>{if(e.source===parent)w.postMessage(e.data)};
  </script>`;
  function stop(){setBusy(false)}
  useEffect(()=>{
    if(!busy)return;
    function receive(e:MessageEvent){if(e.source===frame.current?.contentWindow&&typeof e.data?.result==='string'){setOut(e.data.result);stop()}}
    window.addEventListener('message',receive);
    const timer=setTimeout(()=>{setOut('Stopped after 60 seconds.');stop()},60000);
    return()=>{clearTimeout(timer);window.removeEventListener('message',receive)}
  },[busy,runId]);
  function run(){setOut('Loading runtime…');setRunId(v=>v+1);setBusy(true)}
  return (
    <>
      {busy&&<iframe title="Isolated code runner" key={runId} hidden ref={frame} sandbox="allow-scripts" srcDoc={sandbox} onLoad={()=>frame.current?.contentWindow?.postMessage({mode:sql?'sql':'python',code},'*')}/>}
      <h3>{sql ? "SQLite query playground" : "Python browser IDE"}</h3>
      <p>
        {sql
          ? "Read-only sample tables: students(id, name, score), projects(student_id, title). Up to 100 result rows."
          : "Run your own Python code in a temporary browser worker. Never paste secrets or untrusted code. It is not a hardened security sandbox."}{" "}
        Runtime downloads from jsDelivr; network access required initially.
      </p>
      <textarea
        className="v11-code"
        rows={8}
        value={code}
        maxLength={10000}
        aria-label={mode + " editor"}
        onChange={(e) => setCode(e.target.value)}
      />
      <Button variant="ghost" className="pill primary" onClick={run} disabled={busy}>
        Run {mode}
      </Button>{" "}
      <Button
        variant="ghost"
        className="pill"
        disabled={!busy}
        onClick={() => {
          stop();
          setOut("Stopped.");
        }}
      >
        Stop
      </Button>
      <pre aria-live="polite">{out || "Output appears here."}</pre>
    </>
  );
}


const runtime="let py;\nself.onmessage = async (e) => {\n  const { mode, code } = e.data;\n  try {\n    if (!py) {\n      importScripts(\"https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js\");\n      py = await loadPyodide({ indexURL: \"https://cdn.jsdelivr.net/pyodide/v0.27.7/full/\" });\n    }\n    let output = \"\";\n    py.setStdout({\n      batched: (s) => {\n        if (output.length < 12000) output += s + \"\\n\";\n      },\n    });\n    py.setStderr({\n      batched: (s) => {\n        if (output.length < 12000) output += s + \"\\n\";\n      },\n    });\n    if (mode === \"sql\") {\n      await py.loadPackage(\"sqlite3\");\n      py.globals.set(\"query_input\", code);\n      await py.runPythonAsync(\n        `import sqlite3\\nc = sqlite3.connect(':memory:')\\nc.executescript(\"CREATE TABLE students(id INTEGER, name TEXT, score INTEGER); INSERT INTO students VALUES(1,'Asha',82),(2,'Ravi',91),(3,'Mina',74); CREATE TABLE projects(student_id INTEGER, title TEXT); INSERT INTO projects VALUES(1,'Weather app'),(2,'Portfolio'),(3,'Dashboard');\")\\nc.execute('PRAGMA query_only=ON')\\nallowed={sqlite3.SQLITE_SELECT,sqlite3.SQLITE_READ,sqlite3.SQLITE_FUNCTION,sqlite3.SQLITE_RECURSIVE}\\nc.set_authorizer(lambda action,*args: sqlite3.SQLITE_OK if action in allowed else sqlite3.SQLITE_DENY)\\ncur=c.execute(query_input)\\nprint(' | '.join(d[0] for d in cur.description or []))\\nfor row in cur.fetchmany(100): print(' | '.join(str(v) for v in row))\\nc.close()`,\n      );\n    } else {\n      await py.runPythonAsync(code);\n    }\n    self.postMessage({ output: output.slice(0, 12000) || \"(no printed output)\" });\n  } catch (err) {\n    self.postMessage({ output: String(err).slice(0, 2000) });\n  }\n};\n\n";
