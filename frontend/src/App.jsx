import { useEffect, useMemo, useState } from "react";
import {
  Navigate,
  useNavigate,
  useLocation
} from "react-router-dom";
import api from "./api";

const statuses = ["Applied", "Screening", "Interview", "Offer", "Rejected"];

function Auth({ mode }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  // async function submit(e) {
  //   e.preventDefault();
  //   setError("");
  //   try {
  //     const url = mode === "login" ? "/auth/login" : "/auth/register";
  //     const { data } = await api.post(url, form);
  //     localStorage.setItem("token", data.token);
  //     localStorage.setItem("user", JSON.stringify(data.user));
  //     navigate("/");
  //   } catch (err) {
  //     setError(err.response?.data?.message || "Something went wrong");
  //   }
  // }
  // 
  async function submit(e) {
  e.preventDefault();
  setError("");

  try {
    const url =
      mode === "login"
        ? "/auth/login"
        : "/auth/register";

    const { data } = await api.post(url, form);

    if (mode === "register" && data.requiresOTP) {
      localStorage.setItem(
        "pendingRegistrationEmail",
        data.email
      );

      navigate("/verify-registration", {
        replace: true
      });

      return;
    }

    localStorage.setItem(
      "token",
      data.token
    );

    localStorage.setItem(
      "user",
      JSON.stringify(data.user)
    );

    navigate("/", {
      replace: true
    });

  } catch (err) {
    const data = err.response?.data;

    if (mode === "login" && data?.requiresOTP) {
      localStorage.setItem(
        "pendingRegistrationEmail",
        data.email
      );

      navigate("/verify-registration", {
        replace: true
      });

      return;
    }

    setError(
      data?.message ||
      "Something went wrong"
    );
  }
}

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="brand">Job<span>Tracker</span></div>
        <p className="muted">{mode === "login" ? "Welcome back." : "Create your account."}</p>
        {mode === "register" && (
          <input placeholder="Full name" value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })} required />
        )}
        <input type="email" placeholder="Email" value={form.email}
          onChange={e => setForm({ ...form, email: e.target.value })} required />
        <input type="password" placeholder="Password" value={form.password}
          onChange={e => setForm({ ...form, password: e.target.value })} required />
        {error && <div className="error">{error}</div>}
        <button className="primary">{mode === "login" ? "Login" : "Create account"}</button>
        <button type="button" className="link-btn"
          onClick={() => navigate(mode === "login" ? "/register" : "/login")}>
          {mode === "login" ? "New here? Create an account" : "Already have an account? Login"}
        </button>
      </form>
    </div>
  );
}

function Header({ user, active, setActive, logout }) {
  const items = user.role === "admin"
    ? [["jobs", "Manage Jobs"], ["applications", "Applications"]]
    : [["jobs", "View Jobs"], ["applications", "My Applications"]];

  return (
    <header>
      <div className="brand">Job<span>Tracker</span></div>
      <nav className="nav-tabs">
        {items.map(([key, label]) => (
          <button key={key} className={active === key ? "nav-active" : ""} onClick={() => setActive(key)}>
            {label}
          </button>
        ))}
      </nav>
      <div className="header-actions">
        <span className="role-pill">{user.role === "admin" ? "ADMIN" : "USER"}</span>
        <span className="hello">Hi, {user.name || "there"}</span>
        <button className="ghost" onClick={logout}>Logout</button>
      </div>
    </header>
  );
}

function JobForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial || {
    company: "", position: "", location: "", jobType: "Full-time",
    jobDescription: "", requirements: "", skills: "", link: "", deadline: "", isActive: true
  });
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    try {
      const payload = { ...form, deadline: form.deadline || undefined };
      if (initial?._id) await api.put(`/jobs/${initial._id}`, payload);
      else await api.post("/jobs", payload);
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save job");
    }
  }

  const update = e => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <div className="modal-bg">
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <div><h2>{initial ? "Edit job" : "Add job"}</h2><p className="muted">Only admins can publish jobs.</p></div>
          <button type="button" className="icon-btn" onClick={onClose}>×</button>
        </div>
        <div className="form-grid">
          <input name="company" placeholder="Company *" value={form.company} onChange={update} required />
          <input name="position" placeholder="Position *" value={form.position} onChange={update} required />
          <input name="location" placeholder="Location" value={form.location || ""} onChange={update} />
          <select name="jobType" value={form.jobType || "Full-time"} onChange={update}>
            {["Full-time", "Part-time", "Internship", "Contract", "Remote"].map(x => <option key={x}>{x}</option>)}
          </select>
          <input name="deadline" type="date" value={form.deadline ? String(form.deadline).slice(0, 10) : ""} onChange={update} />
          <input name="link" placeholder="External application link" value={form.link || ""} onChange={update} />
        </div>
        <textarea name="jobDescription" placeholder="Job description" value={form.jobDescription || ""} onChange={update} required />
        <textarea name="requirements" placeholder="Requirements" value={form.requirements || ""} onChange={update} />
        <input name="skills" placeholder="Skills (e.g. Java, SQL, React)" value={form.skills || ""} onChange={update} />
        {initial && (
          <label className="check-row">
            <input type="checkbox" checked={!!form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} />
            Job is visible to users
          </label>
        )}
        {error && <div className="error">{error}</div>}
        <button className="primary">Save job</button>
      </form>
    </div>
  );
}

function ApplyModal({ job, onClose, onSaved }) {
  const [coverNote, setCoverNote] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/applications", { jobId: job._id, coverNote });
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Could not apply");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-bg">
      <form className="modal narrow" onSubmit={submit}>
        <div className="modal-head">
          <div><h2>Apply for {job.position}</h2><p className="muted">{job.company} · {job.location || "Location not specified"}</p></div>
          <button type="button" className="icon-btn" onClick={onClose}>×</button>
        </div>
        <div className="job-detail">
          <h3>Job description</h3>
          <p>{job.jobDescription || "No description provided."}</p>
          {job.requirements && <><h3>Requirements</h3><p>{job.requirements}</p></>}
          {job.skills && <><h3>Skills</h3><p>{job.skills}</p></>}
        </div>
        <textarea placeholder="Optional cover note" value={coverNote} onChange={e => setCoverNote(e.target.value)} />
        {error && <div className="error">{error}</div>}
        <button className="primary" disabled={loading}>{loading ? "Applying..." : "Submit application"}</button>
      </form>
    </div>
  );
}

function UserJobs({ onApplied }) {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const { data } = await api.get("/jobs");
      setJobs(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load jobs");
    }
  }
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => jobs.filter(j => {
    const text = `${j.company} ${j.position} ${j.location} ${j.skills}`.toLowerCase();
    return (filter === "All" || j.jobType === filter) && text.includes(search.toLowerCase());
  }), [jobs, filter, search]);

  return (
    <>
      <div className="hero">
        <div>
          <p className="eyebrow">OPEN POSITIONS</p>
          <h1>Find your next opportunity.</h1>
          <p className="muted">Browse jobs published by the admin and apply in a few clicks.</p>
        </div>
      </div>
      <div className="toolbar">
        <input placeholder="Search company, position or skill..." value={search} onChange={e => setSearch(e.target.value)} />
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option>All</option>
          {["Full-time", "Part-time", "Internship", "Contract", "Remote"].map(x => <option key={x}>{x}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <section className="panel">
        <div className="section-title"><div><h2>Available jobs</h2><p className="muted">{filtered.length} jobs shown</p></div></div>
        {filtered.length === 0 ? <div className="empty">No matching jobs right now.</div> : (
          <div className="job-list">
            {filtered.map(job => (
              <article className="job-card" key={job._id}>
                <div className="company-logo">{job.company?.charAt(0).toUpperCase()}</div>
                <div className="job-main">
                  <div className="job-title">
                    <div>
                      <h3>{job.position}</h3>
                      <p>{job.company}{job.location ? ` · ${job.location}` : ""}</p>
                    </div>
                    <span className="badge neutral">{job.jobType}</span>
                  </div>
                  <p className="job-preview">{job.jobDescription}</p>
                  <div className="chips">
                    {(job.skills || "").split(",").map(s => s.trim()).filter(Boolean).slice(0, 6).map(s => <span className="chip" key={s}>{s}</span>)}
                  </div>
                  <div className="job-actions">
                    <button onClick={() => setSelected(job)}>View & Apply</button>
                    {job.application && <span className="badge applied">Applied</span>}
                    {job.link && <a href={job.link} target="_blank" rel="noreferrer">External link ↗</a>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      {selected && <ApplyModal job={selected} onClose={() => setSelected(null)}
        onSaved={() => { setSelected(null); load(); onApplied?.(); }} />}
    </>
  );
}

function MyApplications() {
  const [apps, setApps] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    try { setApps((await api.get("/applications/mine")).data); }
    catch (err) { setError(err.response?.data?.message || "Could not load applications"); }
  }
  useEffect(() => { load(); }, []);

  return (
    <>
      <div className="hero">
        <div><p className="eyebrow">APPLICATIONS</p><h1>Track every application.</h1><p className="muted">See where each application stands.</p></div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="stats compact">
        <div className="stat total"><span>Total</span><strong>{apps.length}</strong></div>
        {statuses.map(s => <div className="stat" key={s}><span>{s}</span><strong>{apps.filter(a => a.status === s).length}</strong></div>)}
      </div>
      <section className="panel">
        <div className="section-title"><div><h2>My Applications</h2><p className="muted">{apps.length} submitted</p></div></div>
        {apps.length === 0 ? <div className="empty">You have not applied to any jobs yet. Start from View Jobs.</div> : (
          <div className="job-list">
            {apps.map(app => (
              <article className="job-card" key={app._id}>
                <div className="company-logo">{app.job?.company?.charAt(0).toUpperCase()}</div>
                <div className="job-main">
                  <div className="job-title">
                    <div><h3>{app.job?.position}</h3><p>{app.job?.company}{app.job?.location ? ` · ${app.job.location}` : ""}</p></div>
                    <span className={`badge ${app.status.toLowerCase()}`}>{app.status}</span>
                  </div>
                  <p className="muted">Applied {new Date(app.appliedAt).toLocaleDateString()}</p>
                  {app.coverNote && <p className="notes">{app.coverNote}</p>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try { setJobs((await api.get("/jobs/admin/all")).data); }
    catch (err) { setError(err.response?.data?.message || "Could not load jobs"); }
  }
  useEffect(() => { load(); }, []);

  async function remove(id) {
    if (!confirm("Delete this job? Its applications will also be removed.")) return;
    try { await api.delete(`/jobs/${id}`); load(); }
    catch (err) { setError(err.response?.data?.message || "Could not delete job"); }
  }

  const filtered = jobs.filter(j => `${j.company} ${j.position}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <div className="hero">
        <div><p className="eyebrow">ADMIN CONTROL</p><h1>Manage published jobs.</h1><p className="muted">Add, edit and remove the jobs users can see and apply to.</p></div>
        <button className="primary" onClick={() => setShowAdd(true)}>+ Add job</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="toolbar"><input placeholder="Search jobs..." value={search} onChange={e => setSearch(e.target.value)} /></div>
      <section className="panel">
        <div className="section-title"><div><h2>Manage Jobs</h2><p className="muted">{filtered.length} jobs</p></div></div>
        {filtered.length === 0 ? <div className="empty">No jobs have been added yet.</div> : (
          <div className="job-list">
            {filtered.map(job => (
              <article className="job-card" key={job._id}>
                <div className="company-logo">{job.company?.charAt(0).toUpperCase()}</div>
                <div className="job-main">
                  <div className="job-title">
                    <div><h3>{job.position}</h3><p>{job.company}{job.location ? ` · ${job.location}` : ""}</p></div>
                    <span className={`badge ${job.isActive ? "offer" : "rejected"}`}>{job.isActive ? "Published" : "Hidden"}</span>
                  </div>
                  <p className="job-preview">{job.jobDescription}</p>
                  <div className="job-actions">
                    <span className="muted">{job.applicationCount} application{job.applicationCount === 1 ? "" : "s"}</span>
                    <button onClick={() => setEditing(job)}>Edit</button>
                    <button className="danger-btn" onClick={() => remove(job._id)}>Delete</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      {(showAdd || editing) && <JobForm initial={editing} onClose={() => { setShowAdd(false); setEditing(null); }}
        onSaved={() => { setShowAdd(false); setEditing(null); load(); }} />}
    </>
  );
}

function AdminApplications() {
  const [apps, setApps] = useState([]);
  const [filter, setFilter] = useState("All");
  const [error, setError] = useState("");

  async function load() {
    try { setApps((await api.get("/applications/admin/all")).data); }
    catch (err) { setError(err.response?.data?.message || "Could not load applications"); }
  }
  useEffect(() => { load(); }, []);

  async function changeStatus(id, status) {
    try { await api.patch(`/applications/${id}/status`, { status }); load(); }
    catch (err) { setError(err.response?.data?.message || "Could not update status"); }
  }

  const filtered = apps.filter(a => filter === "All" || a.status === filter);

  return (
    <>
      <div className="hero">
        <div><p className="eyebrow">ADMIN CONTROL</p><h1>Review applications.</h1><p className="muted">See every applicant and update their application status.</p></div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="stats compact">
        <div className="stat total"><span>Total</span><strong>{apps.length}</strong></div>
        {statuses.map(s => <div className="stat" key={s}><span>{s}</span><strong>{apps.filter(a => a.status === s).length}</strong></div>)}
      </div>
      <div className="toolbar">
        <select value={filter} onChange={e => setFilter(e.target.value)}><option>All</option>{statuses.map(s => <option key={s}>{s}</option>)}</select>
      </div>
      <section className="panel">
        <div className="section-title"><div><h2>Applications</h2><p className="muted">{filtered.length} shown</p></div></div>
        {filtered.length === 0 ? <div className="empty">No applications found.</div> : (
          <div className="job-list">
            {filtered.map(app => (
              <article className="job-card" key={app._id}>
                <div className="company-logo">{app.user?.name?.charAt(0).toUpperCase()}</div>
                <div className="job-main">
                  <div className="job-title">
                    <div>
                      <h3>{app.user?.name}</h3>
                      <p>{app.user?.email}</p>
                      <p className="muted">{app.job?.position} · {app.job?.company}</p>
                    </div>
                    <span className={`badge ${app.status.toLowerCase()}`}>{app.status}</span>
                  </div>
                  {app.coverNote && <p className="notes">{app.coverNote}</p>}
                  <div className="job-actions">
                    <label className="inline-label">Update status</label>
                    <select value={app.status} onChange={e => changeStatus(app._id, e.target.value)}>
                      {statuses.map(s => <option key={s}>{s}</option>)}
                    </select>
                    <span className="muted">Applied {new Date(app.appliedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function Analyzer() {
  const [jobDescription, setJobDescription] = useState("");
  const [skills, setSkills] = useState("Java, JavaScript, React, Node.js, Express.js, MongoDB, SQL, REST APIs, Git");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function analyze(e) {
    e.preventDefault(); setLoading(true); setError("");
    try { setResult((await api.post("/analyze", { jobDescription, skills })).data); }
    catch (err) { setError(err.response?.data?.message || "Analysis failed"); }
    finally { setLoading(false); }
  }

  return (
    <section className="panel analyzer">
      <div><h2>AI Job Description Analyzer</h2><p className="muted">Find your skill gaps before applying.</p></div>
      <form onSubmit={analyze}>
        <label>Job description</label>
        <textarea className="large-input" value={jobDescription} onChange={e => setJobDescription(e.target.value)} placeholder="Paste the job description here..." required />
        <label>Your skills</label><input value={skills} onChange={e => setSkills(e.target.value)} />
        <button className="primary" disabled={loading}>{loading ? "Analyzing..." : "Analyze job"}</button>
      </form>
      {error && <div className="error">{error}</div>}
      {result && <div className="analysis-result">
        <div className="score"><strong>{result.matchPercentage}%</strong><span>Skill match</span></div>
        <div className="analysis-grid">
          <div><h3>Matched skills</h3><div className="chips">{result.matchedSkills?.length ? result.matchedSkills.map(s => <span className="chip good" key={s}>✓ {s}</span>) : <span className="muted">No direct matches found.</span>}</div></div>
          <div><h3>Missing skills</h3><div className="chips">{result.missingSkills?.length ? result.missingSkills.map(s => <span className="chip bad" key={s}>✕ {s}</span>) : <span className="muted">No major gaps found.</span>}</div></div>
        </div>
        <h3>Preparation suggestions</h3>
        <ul className="suggestions">{result.suggestions?.map((s, i) => <li key={i}>{s}</li>)}</ul>
        <small className="muted">Analysis source: {result.source === "openai" ? "AI" : "local fallback"}</small>
      </div>}
    </section>
  );
}

// function VerifyOTP() {
//   const navigate = useNavigate();

//   const [email, setEmail] = useState(
//     localStorage.getItem("pendingEmail") || ""
//   );

//   const [otp, setOtp] = useState("");
//   const [error, setError] = useState("");
//   const [message, setMessage] = useState("");
//   const [loading, setLoading] = useState(false);

//   async function verify(e) {
//     e.preventDefault();

//     setError("");
//     setMessage("");
//     setLoading(true);

//     try {
//       const { data } = await api.post("/auth/verify-otp", {
//         email,
//         otp
//       });

//       localStorage.setItem("token", data.token);
//       localStorage.setItem("user", JSON.stringify(data.user));
//       localStorage.removeItem("pendingEmail");

//       navigate("/", { replace: true });

//     } catch (err) {
//       setError(
//         err.response?.data?.message ||
//         "Invalid OTP"
//       );
//     } finally {
//       setLoading(false);
//     }
//   }

//   async function resend() {
//     setError("");
//     setMessage("");

//     try {
//       const { data } = await api.post("/auth/resend-otp", {
//         email
//       });

//       setMessage(data.message);

//     } catch (err) {
//       setError(
//         err.response?.data?.message ||
//         "Could not resend OTP"
//       );
//     }
//   }

//   return (
//     <div className="auth-page">
//       <form className="auth-card" onSubmit={verify}>
//         <div className="brand">
//           Job<span>Tracker</span>
//         </div>

//         <h2>Verify your email</h2>

//         <p className="muted">
//           Enter the 6-digit OTP sent to your email.
//         </p>

//         <input
//           type="email"
//           value={email}
//           onChange={e => setEmail(e.target.value)}
//           placeholder="Email"
//           required
//         />

//         <input
//           type="text"
//           value={otp}
//           onChange={e => setOtp(e.target.value)}
//           placeholder="6-digit OTP"
//           maxLength={6}
//           inputMode="numeric"
//           required
//         />

//         {error && (
//           <div className="error">
//             {error}
//           </div>
//         )}

//         {message && (
//           <div className="success">
//             {message}
//           </div>
//         )}

//         <button
//           className="primary"
//           disabled={loading}
//         >
//           {loading ? "Verifying..." : "Verify Email"}
//         </button>

//         <button
//           type="button"
//           className="link-btn"
//           onClick={resend}
//         >
//           Resend OTP
//         </button>

//         <button
//           type="button"
//           className="link-btn"
//           onClick={() => navigate("/login")}
//         >
//           Back to Login
//         </button>
//       </form>
//     </div>
//   );
// }

function VerifyRegistration() {
  const navigate = useNavigate();

  const [email, setEmail] = useState(
    localStorage.getItem("pendingRegistrationEmail") || ""
  );

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function verifyOTP(e) {
    e.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const { data } = await api.post(
        "/auth/verify-registration",
        {
          email,
          otp
        }
      );

      localStorage.setItem(
        "token",
        data.token
      );

      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );

      localStorage.removeItem(
        "pendingRegistrationEmail"
      );

      navigate("/", {
        replace: true
      });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Invalid OTP"
      );
    } finally {
      setLoading(false);
    }
  }

  async function resendOTP() {
    setError("");
    setMessage("");

    try {
      const { data } = await api.post(
        "/auth/resend-registration-otp",
        {
          email
        }
      );

      setMessage(data.message);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Could not resend OTP"
      );
    }
  }

  return (
    <div className="auth-page">
      <form
        className="auth-card"
        onSubmit={verifyOTP}
      >
        <div className="brand">
          Job<span>Tracker</span>
        </div>

        <h2>Verify your email</h2>

        <p className="muted">
          Enter the 6-digit OTP sent to your email.
        </p>

        <input
          type="email"
          value={email}
          onChange={e =>
            setEmail(e.target.value)
          }
          placeholder="Email"
          required
        />

        <input
          type="text"
          value={otp}
          onChange={e =>
            setOtp(
              e.target.value
                .replace(/\D/g, "")
                .slice(0, 6)
            )
          }
          placeholder="Enter 6-digit OTP"
          maxLength={6}
          inputMode="numeric"
          required
        />

        {error && (
          <div className="error">
            {error}
          </div>
        )}

        {message && (
          <div className="success">
            {message}
          </div>
        )}

        <button
          className="primary"
          disabled={loading}
        >
          {loading
            ? "Verifying..."
            : "Verify Email"}
        </button>

        <button
          type="button"
          className="link-btn"
          onClick={resendOTP}
        >
          Resend OTP
        </button>

        <button
          type="button"
          className="link-btn"
          onClick={() => {
            localStorage.removeItem(
              "pendingRegistrationEmail"
            );

            navigate("/register");
          }}
        >
          Back to Registration
        </button>
      </form>
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const [active, setActive] = useState("jobs");
  const [refresh, setRefresh] = useState(0);

  function logout() { localStorage.clear(); navigate("/login"); }

  return (
    <div className="app">
      <Header user={user} active={active} setActive={setActive} logout={logout} />
      <main key={refresh}>
        {user.role === "admin"
          ? active === "jobs" ? <AdminJobs /> : <AdminApplications />
          : active === "jobs" ? <><UserJobs onApplied={() => setRefresh(x => x + 1)} /><Analyzer /></> : <MyApplications />}
      </main>
    </div>
  );
}

// export default function App() {
//   const token = localStorage.getItem("token");
//   const path = window.location.pathname;

//   if (!token && path !== "/login" && path !== "/register") return <Navigate to="/login" />;
//   if (token && (path === "/login" || path === "/register")) return <Navigate to="/" />;
//   if (path === "/register") return <Auth mode="register" />;
//   if (path === "/login") return <Auth mode="login" />;
//   return <Dashboard />;
// }

// export default function App() {
//   const token = localStorage.getItem("token");
//   const path = window.location.pathname;

//   const pendingEmail =
//   localStorage.getItem("pendingRegistrationEmail");

//     if (path === "/verify-registration") {
//     if (token) {
//       return <Navigate to="/" replace />;
//     }

//     if (!pendingEmail) {
//       return <Navigate to="/register" replace />;
//     }

//     return <VerifyOTP />;
//   }

//   if (!token && path !== "/login" && path !== "/register") {
//     return <Navigate to="/login" replace />;
//   }

//   if (
//     token &&
//     (path === "/login" || path === "/register")
//   ) {
//     return <Navigate to="/" replace />;
//   }

//   if (path === "/register") {
//     return <Auth mode="register" />;
//   }

//   if (path === "/login") {
//     return <Auth mode="login" />;
//   }

// //   return <Dashboard />;
// // }
// export default function App() {
//   const token = localStorage.getItem("token");
//   const path = window.location.pathname;

//   const pendingEmail =
//     localStorage.getItem(
//       "pendingRegistrationEmail"
//     );

//   if (path === "/verify-registration") {
//     if (token) {
//       return <Navigate to="/" replace />;
//     }

//     if (!pendingEmail) {
//       return <Navigate to="/register" replace />;
//     }

//     return <VerifyRegistration />;
//   }

//   if (
//     !token &&
//     path !== "/login" &&
//     path !== "/register"
//   ) {
//     return <Navigate to="/login" replace />;
//   }

//   if (
//     token &&
//     (path === "/login" || path === "/register")
//   ) {
//     return <Navigate to="/" replace />;
//   }

//   if (path === "/register") {
//     return <Auth mode="register" />;
//   }

//   if (path === "/login") {
//     return <Auth mode="login" />;
//   }

//   return <Dashboard />;
// }

export default function App() {
  const token = localStorage.getItem("token");
  const location = useLocation();

  const path = location.pathname;

  const pendingEmail =
    localStorage.getItem(
      "pendingRegistrationEmail"
    );

  if (path === "/verify-registration") {
    if (token) {
      return (
        <Navigate
          to="/"
          replace
        />
      );
    }

    if (!pendingEmail) {
      return (
        <Navigate
          to="/register"
          replace
        />
      );
    }

    return <VerifyRegistration />;
  }

  if (
    !token &&
    path !== "/login" &&
    path !== "/register"
  ) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  if (
    token &&
    (
      path === "/login" ||
      path === "/register"
    )
  ) {
    return (
      <Navigate
        to="/"
        replace
      />
    );
  }

  if (path === "/register") {
    return <Auth mode="register" />;
  }

  if (path === "/login") {
    return <Auth mode="login" />;
  }

  return <Dashboard />;
}