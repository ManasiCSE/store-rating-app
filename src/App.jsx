import { useState, createContext, useContext, useEffect } from "react";

// ─── Auth Context ────────────────────────────────────────────────────────────
// global authentication context for the application
// stores logged in user information
const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

const API = "http://localhost:5000/api"; // proxy to http://localhost:3000

function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("sr_user")); } catch { return null; }
  });

  // login request sends to backend API 
// stores JWT token and user information after login
  const login = async (email, password) => {
    const res = await fetch(`${API}/auth/login`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error((await res.json()).message || "Login failed");
    const data = await res.json();
    localStorage.setItem("sr_user", JSON.stringify(data.user));
    localStorage.setItem("sr_token", data.access_token);
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem("sr_user");
    localStorage.removeItem("sr_token");
    setUser(null);
  };

  const authFetch = (url, opts = {}) => {
    const token = localStorage.getItem("sr_token");
    return fetch(`${API}${url}`, {
      ...opts,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(opts.headers || {}) },
    });
  };

  return <AuthContext.Provider value={{ user, login, logout, authFetch }}>{children}</AuthContext.Provider>;
}

// ─── Validation helpers ──────────────────────────────────────────────────────
const validators = {
  name: (v) => v.length >= 3 && v.length <= 60 ? "" : "Name must be 20–60 characters.",
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Enter a valid email address.",
  address: (v) => v.length > 0 && v.length <= 400 ? "" : "Address required (max 400 characters).",
  password: (v) =>
    /^(?=.*[A-Z])(?=.*[!@#$%^&*]).{8,16}$/.test(v) ? ""
    : "Password: 8–16 chars, 1 uppercase, 1 special character.",
};

function useForm(initial, rules) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));
  const validate = () => {
    const errs = {};
    Object.keys(rules).forEach((k) => { const e = rules[k](values[k] || ""); if (e) errs[k] = e; });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };
  return { values, errors, set, validate, setErrors };
}

// ─── Shared UI Components ────────────────────────────────────────────────────
function Field({ label, error, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 13, fontWeight: 500, marginBottom: 4, color: "var(--color-text-secondary)" }}>{label}</label>
      {children}
      {error && <p style={{ fontSize: 12, color: "var(--color-text-danger)", marginTop: 4 }}>{error}</p>}
    </div>
  );
}

function Input({ type = "text", value, onChange, placeholder, style }) {
  return (
    <input type={type} value={value} onChange={onChange} placeholder={placeholder}
      style={{ width: "100%", boxSizing: "border-box", ...style }} />
  );
}

function Button({ children, onClick, disabled, variant = "primary", style }) {
  const base = { padding: "9px 20px", borderRadius: "var(--border-radius-md)", cursor: disabled ? "not-allowed" : "pointer",
    fontSize: 14, fontWeight: 500, transition: "opacity 0.15s", opacity: disabled ? 0.6 : 1 };
  const variants = {
    primary: { background: "#1a1a2e", color: "#fff", border: "none" },
    secondary: { background: "transparent", color: "var(--color-text-primary)", border: "0.5px solid var(--color-border-secondary)" },
    danger: { background: "#A32D2D", color: "#fff", border: "none" },
  };
  return <button onClick={onClick} disabled={disabled} style={{ ...base, ...variants[variant], ...style }}>{children}</button>;
}

function Alert({ type = "error", children }) {
  const colors = { error: { bg: "var(--color-background-danger)", color: "var(--color-text-danger)" },
    success: { bg: "var(--color-background-success)", color: "var(--color-text-success)" } };
  return (
    <div style={{ padding: "10px 14px", borderRadius: "var(--border-radius-md)", fontSize: 13,
      marginBottom: 16, ...colors[type] }}>{children}</div>
  );
}

function StarRating({ value, onChange, readonly }) {
  return (
    <div style={{ display: "flex", gap: 4 }}>
      {[1,2,3,4,5].map((s) => (
        <span key={s} onClick={() => !readonly && onChange && onChange(s)}
          style={{ fontSize: 22, cursor: readonly ? "default" : "pointer", color: s <= value ? "#E4A020" : "var(--color-border-secondary)" }}>★</span>
      ))}
    </div>
  );
}

function SortHeader({ label, field, sortBy, sortOrder, onSort }) {
  const active = sortBy === field;
  return (
    <th onClick={() => onSort(field)} style={{ cursor: "pointer", padding: "10px 12px", textAlign: "left",
      fontSize: 13, fontWeight: 500, color: active ? "var(--color-text-primary)" : "var(--color-text-secondary)",
      borderBottom: "0.5px solid var(--color-border-tertiary)", whiteSpace: "nowrap", userSelect: "none" }}>
      {label} {active ? (sortOrder === "ASC" ? "↑" : "↓") : <span style={{ opacity: 0.3 }}>↕</span>}
    </th>
  );
}

// ─── Login Page ──────────────────────────────────────────────────────────────
function LoginPage({ onGoRegister }) {
  const { login } = useAuth();
  const form = useForm({ email: "", password: "" }, {
    email: validators.email,
    password: (v) => v.length > 0 ? "" : "Password required.",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handle = async () => {
    if (!form.validate()) return;
    setLoading(true); setError("");
    try { await login(form.values.email, form.values.password); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "var(--color-background-tertiary)" }}>
      <div style={{ width: 380, background: "var(--color-background-primary)", borderRadius: "var(--border-radius-lg)",
        border: "0.5px solid var(--color-border-tertiary)", padding: "2rem" }}>
        <h1 style={{ fontSize: 22, fontWeight: 500, marginBottom: 6 }}>Store Ratings</h1>
        <p style={{ fontSize: 14, color: "var(--color-text-secondary)", marginBottom: 24 }}>Sign in to your account</p>
        {error && <Alert>{error}</Alert>}
        <Field label="Email" error={form.errors.email}>
          <Input type="email" value={form.values.email} onChange={form.set("email")} placeholder="you@example.com" />
        </Field>
        <Field label="Password" error={form.errors.password}>
          <Input type="password" value={form.values.password} onChange={form.set("password")} placeholder="••••••••" />
        </Field>
        <Button onClick={handle} disabled={loading} style={{ width: "100%", justifyContent: "center" }}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
        <p style={{ fontSize: 13, textAlign: "center", marginTop: 16, color: "var(--color-text-secondary)" }}>
          Don't have an account?{" "}
          <span onClick={onGoRegister} style={{ color: "var(--color-text-info)", cursor: "pointer" }}>Register</span>
        </p>
      </div>
    </div>
  );
}

// ─── Register Page ───────────────────────────────────────────────────────────
function RegisterPage({ onGoLogin }) {
  const form = useForm({ name: "", email: "", address: "", password: "" }, validators);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  //sends form data to express beckend 
  //and handles new user registration
  const handle = async () => {
    if (!form.validate()) return;
    setLoading(true); setStatus(null);
    try {
  const res = await fetch(`${API}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(form.values),
  });

  let data = {};

  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    throw new Error(data.message || "Server not connected");
  }

  setStatus({
    type: "success",
    msg: "Registered successfully!"
  });

} catch (e) {
  setStatus({
    type: "error",
    msg: e.message
  });
}finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "var(--color-background-tertiary)" }}>
      <div style={{ width: 420, background: "var(--color-background-primary)", borderRadius: "var(--border-radius-lg)",
        border: "0.5px solid var(--color-border-tertiary)", padding: "2rem" }}>
        <h1 style={{ fontSize: 22, fontWeight: 500, marginBottom: 6 }}>Create account</h1>
        <p style={{ fontSize: 14, color: "var(--color-text-secondary)", marginBottom: 24 }}>Join the platform as a normal user</p>
        {status && <Alert type={status.type}>{status.msg}</Alert>}
        <Field label="Full name (3–60 chars)" error={form.errors.name}>
          <Input value={form.values.name} onChange={form.set("name")} placeholder="Your full name" />
        </Field>
        <Field label="Email" error={form.errors.email}>
          <Input type="email" value={form.values.email} onChange={form.set("email")} placeholder="you@example.com" />
        </Field>
        <Field label="Address" error={form.errors.address}>
          <textarea value={form.values.address} onChange={form.set("address")} placeholder="Your address (max 400 chars)"
            style={{ width: "100%", boxSizing: "border-box", minHeight: 72, resize: "vertical" }} />
        </Field>
        <Field label="Password" error={form.errors.password}>
          <Input type="password" value={form.values.password} onChange={form.set("password")} placeholder="8–16 chars, 1 uppercase, 1 special" />
        </Field>
        <Button onClick={handle} disabled={loading} style={{ width: "100%" }}>{loading ? "Creating…" : "Create account"}</Button>
        <p style={{ fontSize: 13, textAlign: "center", marginTop: 16, color: "var(--color-text-secondary)" }}>
          Already have an account?{" "}
          <span onClick={onGoLogin} style={{ color: "var(--color-text-info)", cursor: "pointer" }}>Sign in</span>
        </p>
      </div>
    </div>
  );
}

// ─── Shell / Nav ─────────────────────────────────────────────────────────────
function Shell({ children, activeTab, setActiveTab, tabs }) {
  const { user, logout } = useAuth();
  return (
    <div style={{ minHeight: "100vh", background: "var(--color-background-tertiary)" }}>
      <nav style={{ background: "var(--color-background-primary)", borderBottom: "0.5px solid var(--color-border-tertiary)",
        padding: "0 2rem", display: "flex", alignItems: "center", gap: 24, height: 52 }}>
        <span style={{ fontWeight: 500, fontSize: 15 }}>Store Ratings</span>
        <div style={{ flex: 1, display: "flex", gap: 4 }}>
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              style={{ padding: "6px 14px", borderRadius: "var(--border-radius-md)", border: "none", fontSize: 13,
                background: activeTab === t.id ? "var(--color-background-secondary)" : "transparent",
                fontWeight: activeTab === t.id ? 500 : 400, cursor: "pointer", color: "var(--color-text-primary)" }}>
              {t.label}
            </button>
          ))}
        </div>
        <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{user?.name}</span>
        <Button variant="secondary" onClick={logout} style={{ padding: "5px 12px", fontSize: 12 }}>Logout</Button>
      </nav>
      <main style={{ padding: "2rem", maxWidth: 1100, margin: "0 auto" }}>{children}</main>
    </div>
  );
}

// ─── Admin Dashboard ─────────────────────────────────────────────────────────
function AdminDashboard() {
  const { authFetch } = useAuth();
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [users, setUsers] = useState([]);
  const [stores, setStores] = useState([]);
  const [userFilter, setUserFilter] = useState({ name: "", email: "", address: "", role: "" });
  const [storeFilter, setStoreFilter] = useState({ name: "", address: "" });
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("DESC");
  const [activeTab, setActiveTab] = useState("overview");
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddStore, setShowAddStore] = useState(false);

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "users", label: "Users" },
    { id: "stores", label: "Stores" },
  ];

  useEffect(() => {
    authFetch("/admin/dashboard").then(r => r.json()).then(setStats).catch(() => {});
  }, []);

  const loadUsers = () => {
    const p = new URLSearchParams({ ...userFilter, sortBy, sortOrder });
    authFetch(`/users?${p}`).then(r => r.json()).then(setUsers).catch(() => {});
  };
  const loadStores = () => {
    const p = new URLSearchParams({ ...storeFilter, sortBy, sortOrder });
    authFetch(`/stores?${p}`).then(r => r.json()).then(setStores).catch(() => {});
  };

  useEffect(() => { if (activeTab === "users") loadUsers(); }, [activeTab, sortBy, sortOrder]);
  useEffect(() => { if (activeTab === "stores") loadStores(); }, [activeTab, sortBy, sortOrder]);

  const handleSort = (field) => {
    if (sortBy === field) setSortOrder(o => o === "ASC" ? "DESC" : "ASC");
    else { setSortBy(field); setSortOrder("ASC"); }
  };

  return (
    <Shell activeTab={activeTab} setActiveTab={setActiveTab} tabs={tabs}>
      {activeTab === "overview" && (
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 500, marginBottom: 20 }}>Overview</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 32 }}>
            {[
              { label: "Total users", value: stats.totalUsers },
              { label: "Total stores", value: stats.totalStores },
              { label: "Ratings submitted", value: stats.totalRatings },
            ].map((s) => (
              <div key={s.label} style={{ background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", padding: "1rem" }}>
                <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: 6 }}>{s.label}</p>
                <p style={{ fontSize: 28, fontWeight: 500 }}>{s.value}</p>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <Button onClick={() => { setActiveTab("users"); setShowAddUser(true); }}>+ Add user</Button>
            <Button variant="secondary" onClick={() => { setActiveTab("stores"); setShowAddStore(true); }}>+ Add store</Button>
          </div>
        </div>
      )}

      {activeTab === "users" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 500 }}>Users</h2>
            <Button onClick={() => setShowAddUser(true)}>+ Add user</Button>
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
            {["name", "email", "address"].map((f) => (
              <input key={f} value={userFilter[f]} onChange={e => setUserFilter(v => ({ ...v, [f]: e.target.value }))}
                placeholder={`Filter by ${f}`} style={{ flex: 1, minWidth: 140 }} />
            ))}
            <select value={userFilter.role} onChange={e => setUserFilter(v => ({ ...v, role: e.target.value }))}
              style={{ flex: 1, minWidth: 140 }}>
              <option value="">All roles</option>
              <option value="admin">Admin</option>
              <option value="user">User</option>
              <option value="store_owner">Store Owner</option>
            </select>
            <Button onClick={loadUsers}>Search</Button>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", background: "var(--color-background-primary)",
              border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)" }}>
              <thead>
                <tr>
                  {[["name","Name"],["email","Email"],["address","Address"],["role","Role"]].map(([f,l]) => (
                    <SortHeader key={f} label={l} field={f} sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={{ borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                    <td style={{ padding: "10px 12px", fontSize: 14 }}>{u.name}</td>
                    <td style={{ padding: "10px 12px", fontSize: 14 }}>{u.email}</td>
                    <td style={{ padding: "10px 12px", fontSize: 13, color: "var(--color-text-secondary)", maxWidth: 200 }}>{u.address}</td>
                    <td style={{ padding: "10px 12px", fontSize: 13 }}>
                      <span style={{ padding: "3px 8px", borderRadius: 99, fontSize: 12,
                        background: u.role === "admin" ? "var(--color-background-info)" : u.role === "store_owner" ? "var(--color-background-warning)" : "var(--color-background-secondary)",
                        color: u.role === "admin" ? "var(--color-text-info)" : u.role === "store_owner" ? "var(--color-text-warning)" : "var(--color-text-secondary)" }}>
                        {u.role}
                      </span>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && <tr><td colSpan={4} style={{ padding: "2rem", textAlign: "center", fontSize: 14, color: "var(--color-text-secondary)" }}>No users found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "stores" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 500 }}>Stores</h2>
            <Button onClick={() => setShowAddStore(true)}>+ Add store</Button>
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <input value={storeFilter.name} onChange={e => setStoreFilter(v => ({ ...v, name: e.target.value }))} placeholder="Filter by name" style={{ flex: 1 }} />
            <input value={storeFilter.address} onChange={e => setStoreFilter(v => ({ ...v, address: e.target.value }))} placeholder="Filter by address" style={{ flex: 1 }} />
            <Button onClick={loadStores}>Search</Button>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", background: "var(--color-background-primary)",
              border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)" }}>
              <thead>
                <tr>
                  {[["name","Name"],["email","Email"],["address","Address"]].map(([f,l]) => (
                    <SortHeader key={f} label={l} field={f} sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
                  ))}
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: 13, fontWeight: 500,
                    color: "var(--color-text-secondary)", borderBottom: "0.5px solid var(--color-border-tertiary)" }}>Avg rating</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((s) => (
                  <tr key={s.id} style={{ borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                    <td style={{ padding: "10px 12px", fontSize: 14 }}>{s.name}</td>
                    <td style={{ padding: "10px 12px", fontSize: 14 }}>{s.email}</td>
                    <td style={{ padding: "10px 12px", fontSize: 13, color: "var(--color-text-secondary)" }}>{s.address}</td>
                    <td style={{ padding: "10px 12px", fontSize: 14 }}>
                      {s.averageRating ? <><span style={{ color: "#E4A020" }}>★</span> {s.averageRating}</> : "—"}
                    </td>
                  </tr>
                ))}
                {stores.length === 0 && <tr><td colSpan={4} style={{ padding: "2rem", textAlign: "center", fontSize: 14, color: "var(--color-text-secondary)" }}>No stores found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Shell>
  );
}

// ─── User Dashboard ──────────────────────────────────────────────────────────
function UserDashboard() {
  const { authFetch } = useAuth();
  const [stores, setStores] = useState([]);
  const [search, setSearch] = useState({ name: "", address: "" });
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("ASC");
  const [activeTab, setActiveTab] = useState("stores");
  const [ratingModal, setRatingModal] = useState(null); // { store }
  const [pendingRating, setPendingRating] = useState(0);
  const [saving, setSaving] = useState(false);

  const tabs = [{ id: "stores", label: "Stores" }, { id: "password", label: "Change password" }];

  const loadStores = () => {
    const p = new URLSearchParams({ ...search, sortBy, sortOrder });
    authFetch(`/stores?${p}`).then(r => r.json()).then(setStores).catch(() => {});
  };

  useEffect(() => { loadStores(); }, [sortBy, sortOrder]);

  const handleSort = (field) => {
    if (sortBy === field) setSortOrder(o => o === "ASC" ? "DESC" : "ASC");
    else { setSortBy(field); setSortOrder("ASC"); }
  };

  const openRating = (store) => { setRatingModal(store); setPendingRating(store.myRating || 0); };

  const submitRating = async () => {
    if (!pendingRating) return;
    setSaving(true);
    await authFetch(`/ratings`, { method: "POST", body: JSON.stringify({ storeId: ratingModal.id, value: pendingRating }) });
    setSaving(false);
    setRatingModal(null);
    loadStores();
  };

  return (
    <Shell activeTab={activeTab} setActiveTab={setActiveTab} tabs={tabs}>
      {activeTab === "stores" && (
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 500, marginBottom: 16 }}>All stores</h2>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <input value={search.name} onChange={e => setSearch(v => ({ ...v, name: e.target.value }))} placeholder="Search by name" style={{ flex: 1 }} />
            <input value={search.address} onChange={e => setSearch(v => ({ ...v, address: e.target.value }))} placeholder="Search by address" style={{ flex: 1 }} />
            <Button onClick={loadStores}>Search</Button>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", background: "var(--color-background-primary)",
              border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)" }}>
              <thead>
                <tr>
                  {[["name","Store name"],["address","Address"]].map(([f,l]) => (
                    <SortHeader key={f} label={l} field={f} sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
                  ))}
                  <th style={{ padding: "10px 12px", fontSize: 13, fontWeight: 500, color: "var(--color-text-secondary)",
                    borderBottom: "0.5px solid var(--color-border-tertiary)", textAlign: "left" }}>Overall rating</th>
                  <th style={{ padding: "10px 12px", fontSize: 13, fontWeight: 500, color: "var(--color-text-secondary)",
                    borderBottom: "0.5px solid var(--color-border-tertiary)", textAlign: "left" }}>Your rating</th>
                  <th style={{ padding: "10px 12px", borderBottom: "0.5px solid var(--color-border-tertiary)" }}></th>
                </tr>
              </thead>
              <tbody>
                {stores.map((s) => (
                  <tr key={s.id} style={{ borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                    <td style={{ padding: "10px 12px", fontSize: 14, fontWeight: 500 }}>{s.name}</td>
                    <td style={{ padding: "10px 12px", fontSize: 13, color: "var(--color-text-secondary)" }}>{s.address}</td>
                    <td style={{ padding: "10px 12px" }}>
                      {s.averageRating ? <StarRating value={Math.round(s.averageRating)} readonly /> : <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>No ratings</span>}
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      {s.myRating ? <StarRating value={s.myRating} readonly /> : <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>—</span>}
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <Button variant="secondary" onClick={() => openRating(s)} style={{ fontSize: 12, padding: "5px 12px" }}>
                        {s.myRating ? "Edit rating" : "Rate"}
                      </Button>
                    </td>
                  </tr>
                ))}
                {stores.length === 0 && <tr><td colSpan={5} style={{ padding: "2rem", textAlign: "center", fontSize: 14, color: "var(--color-text-secondary)" }}>No stores found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {activeTab === "password" && <ChangePasswordForm />}

      {ratingModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "var(--color-background-primary)", borderRadius: "var(--border-radius-lg)", padding: "1.5rem", width: 340 }}>
            <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 4 }}>Rate {ratingModal.name}</h3>
            <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: 20 }}>Select a rating from 1 to 5 stars</p>
            <StarRating value={pendingRating} onChange={setPendingRating} />
            <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
              <Button onClick={submitRating} disabled={!pendingRating || saving}>{saving ? "Saving…" : "Submit"}</Button>
              <Button variant="secondary" onClick={() => setRatingModal(null)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}

// ─── Store Owner Dashboard ───────────────────────────────────────────────────
function StoreOwnerDashboard() {
  const { authFetch } = useAuth();
  const [data, setData] = useState(null);
  const [sortBy, setSortBy] = useState("submittedAt");
  const [sortOrder, setSortOrder] = useState("DESC");
  const [activeTab, setActiveTab] = useState("ratings");

  const tabs = [{ id: "ratings", label: "My store" }, { id: "password", label: "Change password" }];

  useEffect(() => {
    authFetch("/stores/owner/dashboard").then(r => r.json()).then(setData).catch(() => {});
  }, []);

  const handleSort = (field) => {
    if (sortBy === field) setSortOrder(o => o === "ASC" ? "DESC" : "ASC");
    else { setSortBy(field); setSortOrder("ASC"); }
  };

  const sorted = data?.raters ? [...data.raters].sort((a, b) => {
    const va = a[sortBy] ?? ""; const vb = b[sortBy] ?? "";
    return sortOrder === "ASC" ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
  }) : [];

  return (
    <Shell activeTab={activeTab} setActiveTab={setActiveTab} tabs={tabs}>
      {activeTab === "ratings" && (
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 500, marginBottom: 4 }}>{data?.store?.name ?? "Your store"}</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <StarRating value={Math.round(data?.averageRating || 0)} readonly />
            <span style={{ fontSize: 15, fontWeight: 500 }}>{data?.averageRating ?? "—"}</span>
            <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>({sorted.length} ratings)</span>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", background: "var(--color-background-primary)",
            border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)" }}>
            <thead>
              <tr>
                {[["userName","User"],["userEmail","Email"],["rating","Rating"],["submittedAt","Date"]].map(([f,l]) => (
                  <SortHeader key={f} label={l} field={f} sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((r, i) => (
                <tr key={i} style={{ borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                  <td style={{ padding: "10px 12px", fontSize: 14 }}>{r.userName}</td>
                  <td style={{ padding: "10px 12px", fontSize: 14 }}>{r.userEmail}</td>
                  <td style={{ padding: "10px 12px" }}><StarRating value={r.rating} readonly /></td>
                  <td style={{ padding: "10px 12px", fontSize: 13, color: "var(--color-text-secondary)" }}>
                    {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : "—"}
                  </td>
                </tr>
              ))}
              {sorted.length === 0 && <tr><td colSpan={4} style={{ padding: "2rem", textAlign: "center", fontSize: 14, color: "var(--color-text-secondary)" }}>No ratings yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {activeTab === "password" && <ChangePasswordForm />}
    </Shell>
  );
}

// ─── Change Password Form ────────────────────────────────────────────────────
function ChangePasswordForm() {
  const { authFetch } = useAuth();
  const form = useForm({ current: "", newPass: "", confirm: "" }, {
    current: (v) => v.length > 0 ? "" : "Current password required.",
    newPass: validators.password,
    confirm: (v) => v.length > 0 ? "" : "Please confirm your password.",
  });
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (!form.validate()) return;
    if (form.values.newPass !== form.values.confirm) {
      form.setErrors(e => ({ ...e, confirm: "Passwords do not match." })); return;
    }
    setLoading(true); setStatus(null);
    try {
      const res = await authFetch("/auth/password", { method: "PATCH", body: JSON.stringify({ oldPassword: form.values.current, newPassword: form.values.newPass }) });
      if (!res.ok) throw new Error((await res.json()).message);
      setStatus({ type: "success", msg: "Password updated successfully." });
    } catch (e) { setStatus({ type: "error", msg: e.message }); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 420 }}>
      <h2 style={{ fontSize: 18, fontWeight: 500, marginBottom: 20 }}>Change password</h2>
      {status && <Alert type={status.type}>{status.msg}</Alert>}
      <Field label="Current password" error={form.errors.current}><Input type="password" value={form.values.current} onChange={form.set("current")} /></Field>
      <Field label="New password" error={form.errors.newPass}><Input type="password" value={form.values.newPass} onChange={form.set("newPass")} placeholder="8–16 chars, 1 uppercase, 1 special" /></Field>
      <Field label="Confirm new password" error={form.errors.confirm}><Input type="password" value={form.values.confirm} onChange={form.set("confirm")} /></Field>
      <Button onClick={handle} disabled={loading}>{loading ? "Saving…" : "Update password"}</Button>
    </div>
  );
}

// ─── Root App ────────────────────────────────────────────────────────────────
function AppInner() {
  const { user } = useAuth();
  const [page, setPage] = useState("login");

  if (!user) {
    if (page === "register") return <RegisterPage onGoLogin={() => setPage("login")} />;
    return <LoginPage onGoRegister={() => setPage("register")} />;
  }

  if (user.role === "admin") return <AdminDashboard />;
  if (user.role === "store_owner") return <StoreOwnerDashboard />;
  return <UserDashboard />;
}

export default function App() {
  return <AuthProvider><AppInner /></AuthProvider>;
}
