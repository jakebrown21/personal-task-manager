const { useState, useEffect, useRef } = React;

const PRIORITIES = {
  high: { label: "High", color: "#ef4444" },
  medium: { label: "Medium", color: "#f59e0b" },
  low: { label: "Low", color: "#22c55e" }
};

const isOverdue = d => d && new Date(d) < new Date();
const isDueSoon = d => {
  if (!d) return false;
  const diff = new Date(d) - new Date();
  return diff > 0 && diff < 24 * 60 * 60 * 1000;
};
const formatDate = d => d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : null;

const STORAGE_KEY = "ptm_tasks_v1";
const loadTasks = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; } };
const saveTasks = tasks => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); } catch {} };

let idCounter = Date.now();
const uid = () => `t_${idCounter++}`;

const DAYS = ["Su","Mo","Tu","We","Th","Fr","Sa"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function Calendar({ value, onChange, onClose }) {
  const today = new Date(); today.setHours(0,0,0,0);
  const init = value ? new Date(value) : new Date(today);
  const [view, setView] = useState({ year: init.getFullYear(), month: init.getMonth() });

  const firstDay = new Date(view.year, view.month, 1).getDay();
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();

  const prev = () => setView(v => v.month === 0 ? { year: v.year - 1, month: 11 } : { ...v, month: v.month - 1 });
  const next = () => setView(v => v.month === 11 ? { year: v.year + 1, month: 0 } : { ...v, month: v.month + 1 });

  const select = day => {
    const d = new Date(view.year, view.month, day);
    onChange(d.toISOString().split("T")[0]);
    onClose();
  };

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let i = 1; i <= daysInMonth; i++) cells.push(i);

  return (
    <div style={{ position:"absolute", zIndex:100, background:"#1e293b", border:"1px solid #334155", borderRadius:12, padding:16, width:260, boxShadow:"0 8px 32px #0008", top:"calc(100% + 6px)", left:0 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
        <button onClick={prev} style={{ background:"none", border:"none", color:"#94a3b8", cursor:"pointer", fontSize:18, padding:"0 4px" }}>‹</button>
        <span style={{ fontSize:14, fontWeight:600, color:"#f1f5f9" }}>{MONTHS[view.month]} {view.year}</span>
        <button onClick={next} style={{ background:"none", border:"none", color:"#94a3b8", cursor:"pointer", fontSize:18, padding:"0 4px" }}>›</button>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:2, marginBottom:4 }}>
        {DAYS.map(d => <div key={d} style={{ textAlign:"center", fontSize:11, color:"#64748b", fontWeight:600, padding:"2px 0" }}>{d}</div>)}
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:2 }}>
        {cells.map((day, i) => {
          if (!day) return <div key={`e${i}`} />;
          const cellDate = new Date(view.year, view.month, day); cellDate.setHours(0,0,0,0);
          const isToday = cellDate.getTime() === today.getTime();
          const isSelected = value && new Date(value).toDateString() === cellDate.toDateString();
          const isPast = cellDate < today;
          return (
            <button key={day} onClick={() => select(day)} style={{
              background: isSelected ? "#6366f1" : isToday ? "#334155" : "none",
              border:"none", borderRadius:6, padding:"5px 0",
              color: isSelected ? "#fff" : isPast ? "#475569" : "#f1f5f9",
              fontSize:13, cursor:"pointer", fontWeight: isToday ? 700 : 400, textAlign:"center"
            }}>{day}</button>
          );
        })}
      </div>
      {value && (
        <button onClick={() => { onChange(""); onClose(); }} style={{ marginTop:10, width:"100%", background:"none", border:"1px solid #334155", borderRadius:8, padding:"6px 0", color:"#94a3b8", fontSize:12, cursor:"pointer" }}>Clear date</button>
      )}
    </div>
  );
}

function DatePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} style={{ position:"relative", flex:1 }}>
      <button onClick={() => setOpen(o => !o)} style={{
        width:"100%", background:"#0f172a", border:"1px solid #334155", borderRadius:8,
        padding:"9px 12px", color: value ? "#f1f5f9" : "#64748b", fontSize:13, cursor:"pointer",
        textAlign:"left", display:"flex", alignItems:"center", gap:8
      }}>
        <span>📅</span>
        <span>{value ? formatDate(value) : "Set due date"}</span>
      </button>
      {open && <Calendar value={value} onChange={onChange} onClose={() => setOpen(false)} />}
    </div>
  );
}

function App() {
  const [tasks, setTasks] = useState(loadTasks);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({ title:"", due:"", priority:"medium" });

  useEffect(() => { saveTasks(tasks); }, [tasks]);

  const addTask = () => {
    if (!form.title.trim()) return;
    setTasks(prev => [...prev, { id:uid(), title:form.title.trim(), due:form.due, priority:form.priority, done:false, created:new Date().toISOString() }]);
    setForm({ title:"", due:"", priority:"medium" });
  };

  const toggle = id => setTasks(prev => prev.map(t => t.id === id ? { ...t, done:!t.done } : t));
  const remove = id => setTasks(prev => prev.filter(t => t.id !== id));

  const visible = tasks.filter(t => filter === "all" ? true : filter === "active" ? !t.done : t.done);
  const total = tasks.length, done = tasks.filter(t => t.done).length, pct = total ? Math.round(done/total*100) : 0;

  const statusColor = t => {
    if (t.done) return "#6b7280";
    if (isOverdue(t.due)) return "#ef4444";
    if (isDueSoon(t.due)) return "#f59e0b";
    return "#6b7280";
  };

  return (
    <div style={{ minHeight:"100vh", background:"#0f172a", color:"#f1f5f9", fontFamily:"system-ui,sans-serif", padding:"24px 16px" }}>
      <div style={{ maxWidth:600, margin:"0 auto" }}>
        <div style={{ marginBottom:28 }}>
          <h1 style={{ margin:0, fontSize:26, fontWeight:700, color:"#f8fafc" }}>My Tasks</h1>
          <p style={{ margin:"4px 0 0", color:"#94a3b8", fontSize:14 }}>{done} of {total} completed</p>
        </div>

        {total > 0 && (
          <div style={{ marginBottom:24, background:"#1e293b", borderRadius:12, padding:"16px 20px" }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8, fontSize:13, color:"#94a3b8" }}>
              <span>Progress</span>
              <span style={{ color: pct===100 ? "#22c55e" : "#f8fafc", fontWeight:600 }}>{pct}%</span>
            </div>
            <div style={{ background:"#334155", borderRadius:8, height:8 }}>
              <div style={{ background: pct===100 ? "#22c55e" : "#6366f1", width:`${pct}%`, height:8, borderRadius:8, transition:"width 0.4s" }} />
            </div>
            <div style={{ display:"flex", gap:16, marginTop:12, fontSize:12, color:"#94a3b8" }}>
              <span>📋 {total} total</span>
              <span>✅ {done} done</span>
              <span>⏳ {total-done} remaining</span>
            </div>
          </div>
        )}

        <div style={{ background:"#1e293b", borderRadius:12, padding:20, marginBottom:20 }}>
          <div style={{ display:"flex", gap:10, marginBottom:12 }}>
            <input
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title:e.target.value }))}
              onKeyDown={e => e.key === "Enter" && addTask()}
              placeholder="Add a new task..."
              style={{ flex:1, background:"#0f172a", border:"1px solid #334155", borderRadius:8, padding:"10px 14px", color:"#f1f5f9", fontSize:14, outline:"none" }}
            />
          </div>
          <div style={{ display:"flex", gap:10, alignItems:"center" }}>
            <DatePicker value={form.due} onChange={due => setForm(f => ({ ...f, due }))} />
            <select
              value={form.priority}
              onChange={e => setForm(f => ({ ...f, priority:e.target.value }))}
              style={{ background:"#0f172a", border:"1px solid #334155", borderRadius:8, padding:"9px 12px", color:"#f1f5f9", fontSize:13, outline:"none" }}
            >
              {Object.entries(PRIORITIES).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <button onClick={addTask} style={{ background:"#6366f1", border:"none", borderRadius:8, padding:"9px 20px", color:"#fff", fontWeight:600, fontSize:14, cursor:"pointer" }}>Add</button>
          </div>
        </div>

        <div style={{ display:"flex", gap:8, marginBottom:16 }}>
          {["all","active","done"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ background: filter===f ? "#6366f1" : "#1e293b", border:"none", borderRadius:8, padding:"7px 16px", color: filter===f ? "#fff" : "#94a3b8", fontWeight:500, fontSize:13, cursor:"pointer", textTransform:"capitalize" }}>{f}</button>
          ))}
        </div>

        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {visible.length === 0 && (
            <div style={{ textAlign:"center", color:"#475569", padding:"40px 0", fontSize:14 }}>
              {filter === "all" ? "No tasks yet. Add one above!" : `No ${filter} tasks.`}
            </div>
          )}
          {visible.sort((a,b) => {
            if (a.done !== b.done) return a.done ? 1 : -1;
            return ({high:0,medium:1,low:2})[a.priority] - ({high:0,medium:1,low:2})[b.priority];
          }).map(t => (
            <div key={t.id} style={{ background:"#1e293b", borderRadius:12, padding:"14px 16px", display:"flex", alignItems:"flex-start", gap:12, opacity: t.done ? 0.6 : 1, transition:"opacity 0.2s" }}>
              <button onClick={() => toggle(t.id)} style={{ marginTop:2, width:20, height:20, borderRadius:"50%", border:`2px solid ${t.done ? "#22c55e" : "#475569"}`, background: t.done ? "#22c55e" : "transparent", cursor:"pointer", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
                {t.done && <span style={{ color:"#fff", fontSize:11, fontWeight:700 }}>✓</span>}
              </button>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                  <span style={{ fontSize:14, fontWeight:500, textDecoration: t.done ? "line-through" : "none", color: t.done ? "#64748b" : "#f1f5f9" }}>{t.title}</span>
                  <span style={{ fontSize:11, fontWeight:600, color:PRIORITIES[t.priority].color, background:PRIORITIES[t.priority].color+"22", borderRadius:4, padding:"2px 7px" }}>{PRIORITIES[t.priority].label}</span>
                </div>
                {t.due && (
                  <div style={{ fontSize:12, marginTop:4, color:statusColor(t) }}>
                    {isOverdue(t.due) && !t.done ? "⚠ Overdue · " : isDueSoon(t.due) && !t.done ? "⏰ Due soon · " : "📅 "}
                    {formatDate(t.due)}
                  </div>
                )}
              </div>
              <button onClick={() => remove(t.id)} style={{ background:"none", border:"none", color:"#475569", cursor:"pointer", fontSize:16, padding:2, lineHeight:1 }}>✕</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
