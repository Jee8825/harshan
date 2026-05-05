import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  Edit3,
  HandHeart,
  LayoutDashboard,
  LogOut,
  PackageCheck,
  Plus,
  RefreshCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api } from "./api.js";

const blankDonation = {
  title: "",
  foodType: "Cooked meals",
  quantity: "",
  pickupAddress: "",
  expiresAt: "",
  imageUrl: "",
  description: "",
  status: "available",
  donor: ""
};

const blankRequest = {
  title: "",
  servingsNeeded: 10,
  urgency: "medium",
  location: "",
  pickupPreference: "Can pick up locally",
  contactName: "",
  contactPhone: "",
  description: "",
  status: "open",
  requestedBy: "",
  donation: ""
};

const blankUser = {
  name: "",
  email: "",
  password: "",
  role: "user",
  phone: "",
  address: "",
  isActive: true
};

function formatDate(value) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function dateInputValue(value) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60 * 1000).toISOString().slice(0, 16);
}

function statusClass(status) {
  return `status status-${status}`;
}

function ownerName(record, key) {
  const owner = record[key];
  return owner?.name || "Unassigned";
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("frn_token") || "");
  const [user, setUser] = useState(null);
  const [activeView, setActiveView] = useState("dashboard");
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");

  const isAdmin = user?.role === "admin";

  async function loadSession(savedToken = token) {
    if (!savedToken) {
      setLoading(false);
      return;
    }

    try {
      const { user: currentUser } = await api("/auth/me", { token: savedToken });
      setUser(currentUser);
      setActiveView(currentUser.role === "admin" ? "admin" : "dashboard");
    } catch {
      localStorage.removeItem("frn_token");
      setToken("");
    } finally {
      setLoading(false);
    }
  }

  async function refreshData() {
    if (!token || !user) return;
    setBusy(true);
    setNotice("");

    try {
      if (isAdmin) {
        const [statsData, userData, donationData, requestData] = await Promise.all([
          api("/admin/stats", { token }),
          api("/admin/users", { token }),
          api("/admin/donations", { token }),
          api("/admin/requests", { token })
        ]);

        setStats(statsData.stats);
        setUsers(userData.users);
        setDonations(donationData.donations);
        setRequests(requestData.requests);
      } else {
        const [donationData, requestData] = await Promise.all([
          api("/donations", { token }),
          api("/requests", { token })
        ]);

        setDonations(donationData.donations);
        setRequests(requestData.requests);
      }
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    loadSession();
  }, []);

  useEffect(() => {
    refreshData();
  }, [user?.id, user?._id]);

  function handleAuth({ user: nextUser, token: nextToken }) {
    localStorage.setItem("frn_token", nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setActiveView(nextUser.role === "admin" ? "admin" : "dashboard");
  }

  function logout() {
    localStorage.removeItem("frn_token");
    setToken("");
    setUser(null);
    setDonations([]);
    setRequests([]);
    setUsers([]);
    setStats(null);
    setActiveView("dashboard");
  }

  const filteredDonations = useMemo(() => {
    const term = query.toLowerCase();
    return donations.filter((donation) =>
      [donation.title, donation.foodType, donation.pickupAddress, ownerName(donation, "donor")]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [donations, query]);

  const filteredRequests = useMemo(() => {
    const term = query.toLowerCase();
    return requests.filter((request) =>
      [request.title, request.location, request.urgency, ownerName(request, "requestedBy")]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [requests, query]);

  if (loading) {
    return <div className="loading-screen">Loading Food Rescue Network...</div>;
  }

  if (!user) {
    return <AuthScreen onAuth={handleAuth} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">
            <HandHeart size={24} />
          </div>
          <div>
            <strong>Food Rescue</strong>
            <span>Network</span>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main navigation">
          <button className={activeView === "dashboard" ? "active" : ""} onClick={() => setActiveView("dashboard")}>
            <LayoutDashboard size={18} />
            Dashboard
          </button>
          <button className={activeView === "donations" ? "active" : ""} onClick={() => setActiveView("donations")}>
            <PackageCheck size={18} />
            Donations
          </button>
          <button className={activeView === "requests" ? "active" : ""} onClick={() => setActiveView("requests")}>
            <ClipboardList size={18} />
            Requests
          </button>
          {isAdmin && (
            <button className={activeView === "admin" ? "active" : ""} onClick={() => setActiveView("admin")}>
              <ShieldCheck size={18} />
              Admin
            </button>
          )}
        </nav>

        <div className="profile-strip">
          <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
          <div>
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
        </div>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">Local MERN app</p>
            <h1>{isAdmin ? "Operations Control" : "Food Rescue Workspace"}</h1>
          </div>
          <div className="topbar-actions">
            <div className="searchbox">
              <Search size={17} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search records" />
            </div>
            <button className="icon-button" title="Refresh data" onClick={refreshData}>
              <RefreshCcw size={18} />
            </button>
            <button className="ghost-button" onClick={logout}>
              <LogOut size={17} />
              Logout
            </button>
          </div>
        </header>

        {notice && <div className="notice">{notice}</div>}
        {busy && <div className="subtle-status">Syncing with local MongoDB...</div>}

        {activeView === "dashboard" && (
          <UserDashboard
            user={user}
            donations={filteredDonations}
            requests={filteredRequests}
            token={token}
            refreshData={refreshData}
            setNotice={setNotice}
          />
        )}
        {activeView === "donations" && (
          <DonationWorkspace
            user={user}
            isAdmin={isAdmin}
            users={users}
            donations={filteredDonations}
            token={token}
            refreshData={refreshData}
            setNotice={setNotice}
          />
        )}
        {activeView === "requests" && (
          <RequestWorkspace
            user={user}
            isAdmin={isAdmin}
            users={users}
            donations={donations}
            requests={filteredRequests}
            token={token}
            refreshData={refreshData}
            setNotice={setNotice}
          />
        )}
        {activeView === "admin" && isAdmin && (
          <AdminWorkspace
            stats={stats}
            users={users}
            donations={filteredDonations}
            requests={filteredRequests}
            token={token}
            refreshData={refreshData}
            setNotice={setNotice}
          />
        )}
      </main>
    </div>
  );
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "admin@foodrescue.local",
    password: "admin12345",
    phone: "",
    address: ""
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const path = mode === "login" ? "/auth/login" : "/auth/register";
      const payload = mode === "login" ? { email: form.email, password: form.password } : form;
      const response = await api(path, { method: "POST", body: payload });
      onAuth(response);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual" aria-label="Food volunteers background">
        <div className="auth-copy">
          <div className="brand-block compact">
            <div className="brand-mark">
              <HandHeart size={24} />
            </div>
            <div>
              <strong>Food Rescue</strong>
              <span>Network</span>
            </div>
          </div>
          <h1>Coordinate local food donations and requests.</h1>
          <p>Run it locally with MongoDB, manage donors and recipients, and keep every rescue record in one place.</p>
        </div>
      </section>

      <section className="auth-panel">
        <div className="panel-heading">
          <p className="eyebrow">{mode === "login" ? "Welcome back" : "Create account"}</p>
          <h2>{mode === "login" ? "Sign in" : "Register as a user"}</h2>
        </div>

        <form className="stack-form" onSubmit={submit}>
          {mode === "register" && (
            <label>
              Name
              <input autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </label>
          )}
          <label>
            Email
            <input autoComplete="email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          </label>
          <label>
            Password
            <input
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
            />
          </label>
          {mode === "register" && (
            <>
              <label>
                Phone
                <input autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
              </label>
              <label>
                Address
                <textarea autoComplete="street-address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
              </label>
            </>
          )}
          {error && <div className="error">{error}</div>}
          <button className="primary-button" type="submit" disabled={busy}>
            {mode === "login" ? <ShieldCheck size={18} /> : <UserPlus size={18} />}
            {busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        <div className="auth-switch">
          <button
            className="text-button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
            }}
          >
            {mode === "login" ? "Need a user account?" : "Already registered?"}
          </button>
        </div>

        <div className="credential-box">
          <strong>Default admin</strong>
          <span>admin@foodrescue.local / admin12345</span>
        </div>
      </section>
    </main>
  );
}

function UserDashboard({ user, donations, requests, token, refreshData, setNotice }) {
  const mineDonations = donations.filter((donation) => donation.donor?._id === user._id);
  const availableDonations = donations.filter((donation) => donation.status === "available" && donation.donor?._id !== user._id);
  const mineRequests = requests.filter((request) => request.requestedBy?._id === user._id);

  return (
    <section className="dashboard-grid">
      <div className="image-banner">
        <div>
          <p className="eyebrow">Today</p>
          <h2>Move surplus food to people who can use it.</h2>
        </div>
      </div>

      <MetricCard label="My donations" value={mineDonations.length} icon={<PackageCheck />} />
      <MetricCard label="Available food" value={availableDonations.length} icon={<HandHeart />} />
      <MetricCard label="My requests" value={mineRequests.length} icon={<ClipboardList />} />

      <div className="section-wide">
        <h2>Available Donations</h2>
        <DonationCards donations={availableDonations.slice(0, 6)} token={token} refreshData={refreshData} setNotice={setNotice} currentUser={user} />
      </div>
    </section>
  );
}

function MetricCard({ label, value, icon }) {
  return (
    <article className="metric-card">
      <div className="metric-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function DonationWorkspace({ user, isAdmin, users, donations, token, refreshData, setNotice }) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankDonation);
  const canManage = (donation) => isAdmin || donation.donor?._id === user._id;
  const visibleDonations = isAdmin ? donations : donations.filter((donation) => donation.donor?._id === user._id || donation.status === "available" || donation.claimedBy?._id === user._id);

  function editDonation(donation) {
    setEditing(donation);
    setForm({
      title: donation.title || "",
      foodType: donation.foodType || "Cooked meals",
      quantity: donation.quantity || "",
      pickupAddress: donation.pickupAddress || "",
      expiresAt: dateInputValue(donation.expiresAt),
      imageUrl: donation.imageUrl || "",
      description: donation.description || "",
      status: donation.status || "available",
      donor: donation.donor?._id || ""
    });
  }

  async function submit(event) {
    event.preventDefault();
    const body = {
      ...form,
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : ""
    };
    const path = isAdmin ? "/admin/donations" : "/donations";
    const editPath = isAdmin ? `/admin/donations/${editing._id}` : `/donations/${editing._id}`;

    try {
      await api(editing ? editPath : path, {
        method: editing ? "PUT" : "POST",
        body,
        token
      });
      setNotice(editing ? "Donation updated." : "Donation created.");
      setEditing(null);
      setForm(blankDonation);
      await refreshData();
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function deleteDonation(id) {
    if (!confirm("Delete this donation?")) return;
    try {
      await api(isAdmin ? `/admin/donations/${id}` : `/donations/${id}`, { method: "DELETE", token });
      setNotice("Donation deleted.");
      await refreshData();
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function completeDonation(id) {
    try {
      await api(`/donations/${id}/complete`, { method: "POST", token });
      setNotice("Donation marked collected.");
      await refreshData();
    } catch (error) {
      setNotice(error.message);
    }
  }

  return (
    <section className="two-column">
      <div className="workspace-panel">
        <div className="section-title">
          <div>
            <p className="eyebrow">Donation CRUD</p>
            <h2>{editing ? "Edit donation" : "Create donation"}</h2>
          </div>
          {editing && (
            <button className="ghost-button" onClick={() => { setEditing(null); setForm(blankDonation); }}>
              Cancel
            </button>
          )}
        </div>
        <DonationForm form={form} setForm={setForm} onSubmit={submit} isAdmin={isAdmin} users={users} editing={editing} />
      </div>

      <div className="workspace-panel">
        <div className="section-title">
          <div>
            <p className="eyebrow">Records</p>
            <h2>{isAdmin ? "All donations" : "My and available donations"}</h2>
          </div>
        </div>
        <DonationCards
          donations={visibleDonations}
          token={token}
          refreshData={refreshData}
          setNotice={setNotice}
          currentUser={user}
          actions={(donation) => (
            <>
              {canManage(donation) && (
                <button className="icon-button" title="Edit donation" onClick={() => editDonation(donation)}>
                  <Edit3 size={16} />
                </button>
              )}
              {canManage(donation) && donation.status === "reserved" && (
                <button className="icon-button success" title="Mark collected" onClick={() => completeDonation(donation._id)}>
                  <CheckCircle2 size={16} />
                </button>
              )}
              {canManage(donation) && (
                <button className="icon-button danger" title="Delete donation" onClick={() => deleteDonation(donation._id)}>
                  <Trash2 size={16} />
                </button>
              )}
            </>
          )}
        />
      </div>
    </section>
  );
}

function DonationForm({ form, setForm, onSubmit, isAdmin, users, editing }) {
  return (
    <form className="stack-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <label>
          Title
          <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
        </label>
        <label>
          Food type
          <select value={form.foodType} onChange={(event) => setForm({ ...form, foodType: event.target.value })}>
            <option>Cooked meals</option>
            <option>Groceries</option>
            <option>Bakery</option>
            <option>Fruits and vegetables</option>
            <option>Packaged food</option>
          </select>
        </label>
        <label>
          Quantity
          <input value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} required />
        </label>
        <label>
          Expires at
          <input type="datetime-local" value={form.expiresAt} onChange={(event) => setForm({ ...form, expiresAt: event.target.value })} required />
        </label>
      </div>
      <label>
        Pickup address
        <textarea value={form.pickupAddress} onChange={(event) => setForm({ ...form, pickupAddress: event.target.value })} required />
      </label>
      <label>
        Image URL
        <input value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} placeholder="Optional internet image URL" />
      </label>
      <label>
        Description
        <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
      </label>
      {isAdmin && (
        <div className="form-grid">
          <label>
            Status
            <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="collected">Collected</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
          <label>
            Donor
            <select value={form.donor} onChange={(event) => setForm({ ...form, donor: event.target.value })}>
              <option value="">Current admin</option>
              {users.map((user) => (
                <option value={user._id} key={user._id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <button className="primary-button" type="submit">
        <Plus size={18} />
        {editing ? "Update donation" : "Create donation"}
      </button>
    </form>
  );
}

function DonationCards({ donations, token, refreshData, setNotice, currentUser, actions }) {
  async function claimDonation(id) {
    try {
      await api(`/donations/${id}/claim`, { method: "POST", token });
      setNotice("Donation reserved for pickup.");
      await refreshData();
    } catch (error) {
      setNotice(error.message);
    }
  }

  if (!donations.length) {
    return <EmptyState text="No donations match this view." />;
  }

  return (
    <div className="card-grid">
      {donations.map((donation) => {
        const canClaim = donation.status === "available" && donation.donor?._id !== currentUser?._id;
        return (
          <article className="donation-card" key={donation._id}>
            <img src={donation.imageUrl} alt="" loading="lazy" />
            <div className="card-body">
              <div className="record-heading">
                <div>
                  <span className={statusClass(donation.status)}>{donation.status}</span>
                  <h3>{donation.title}</h3>
                </div>
                <div className="inline-actions">{actions?.(donation)}</div>
              </div>
              <p>{donation.description || "No description added."}</p>
              <dl className="record-list">
                <div>
                  <dt>Type</dt>
                  <dd>{donation.foodType}</dd>
                </div>
                <div>
                  <dt>Quantity</dt>
                  <dd>{donation.quantity}</dd>
                </div>
                <div>
                  <dt>Pickup</dt>
                  <dd>{donation.pickupAddress}</dd>
                </div>
                <div>
                  <dt>Expires</dt>
                  <dd>{formatDate(donation.expiresAt)}</dd>
                </div>
                <div>
                  <dt>Donor</dt>
                  <dd>{ownerName(donation, "donor")}</dd>
                </div>
                {donation.claimedBy && (
                  <div>
                    <dt>Claimed by</dt>
                    <dd>{donation.claimedBy.name}</dd>
                  </div>
                )}
              </dl>
              {canClaim && (
                <button className="secondary-button" onClick={() => claimDonation(donation._id)}>
                  <HandHeart size={17} />
                  Claim food
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function RequestWorkspace({ user, isAdmin, users, donations, requests, token, refreshData, setNotice }) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankRequest);
  const visibleRequests = isAdmin ? requests : requests.filter((request) => request.requestedBy?._id === user._id || request.status === "open");
  const canManage = (request) => isAdmin || request.requestedBy?._id === user._id;

  function editRequest(request) {
    setEditing(request);
    setForm({
      title: request.title || "",
      servingsNeeded: request.servingsNeeded || 1,
      urgency: request.urgency || "medium",
      location: request.location || "",
      pickupPreference: request.pickupPreference || "",
      contactName: request.contactName || "",
      contactPhone: request.contactPhone || "",
      description: request.description || "",
      status: request.status || "open",
      requestedBy: request.requestedBy?._id || "",
      donation: request.donation?._id || ""
    });
  }

  async function submit(event) {
    event.preventDefault();
    const path = isAdmin ? "/admin/requests" : "/requests";
    const editPath = isAdmin ? `/admin/requests/${editing._id}` : `/requests/${editing._id}`;

    try {
      await api(editing ? editPath : path, {
        method: editing ? "PUT" : "POST",
        body: form,
        token
      });
      setNotice(editing ? "Request updated." : "Request created.");
      setEditing(null);
      setForm(blankRequest);
      await refreshData();
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function deleteRequest(id) {
    if (!confirm("Delete this food request?")) return;
    try {
      await api(isAdmin ? `/admin/requests/${id}` : `/requests/${id}`, { method: "DELETE", token });
      setNotice("Request deleted.");
      await refreshData();
    } catch (error) {
      setNotice(error.message);
    }
  }

  return (
    <section className="two-column">
      <div className="workspace-panel">
        <div className="section-title">
          <div>
            <p className="eyebrow">Request CRUD</p>
            <h2>{editing ? "Edit request" : "Create request"}</h2>
          </div>
          {editing && (
            <button className="ghost-button" onClick={() => { setEditing(null); setForm(blankRequest); }}>
              Cancel
            </button>
          )}
        </div>
        <RequestForm form={form} setForm={setForm} onSubmit={submit} isAdmin={isAdmin} users={users} donations={donations} editing={editing} />
      </div>

      <div className="workspace-panel">
        <div className="section-title">
          <div>
            <p className="eyebrow">Records</p>
            <h2>{isAdmin ? "All requests" : "My and open requests"}</h2>
          </div>
        </div>
        <RequestTable
          requests={visibleRequests}
          actions={(request) => (
            <>
              {canManage(request) && (
                <button className="icon-button" title="Edit request" onClick={() => editRequest(request)}>
                  <Edit3 size={16} />
                </button>
              )}
              {canManage(request) && (
                <button className="icon-button danger" title="Delete request" onClick={() => deleteRequest(request._id)}>
                  <Trash2 size={16} />
                </button>
              )}
            </>
          )}
        />
      </div>
    </section>
  );
}

function RequestForm({ form, setForm, onSubmit, isAdmin, users, donations, editing }) {
  return (
    <form className="stack-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <label>
          Title
          <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
        </label>
        <label>
          Servings needed
          <input type="number" min="1" value={form.servingsNeeded} onChange={(event) => setForm({ ...form, servingsNeeded: event.target.value })} required />
        </label>
        <label>
          Urgency
          <select value={form.urgency} onChange={(event) => setForm({ ...form, urgency: event.target.value })}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label>
          Contact phone
          <input value={form.contactPhone} onChange={(event) => setForm({ ...form, contactPhone: event.target.value })} required />
        </label>
      </div>
      <label>
        Location
        <textarea value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} required />
      </label>
      <label>
        Contact name
        <input value={form.contactName} onChange={(event) => setForm({ ...form, contactName: event.target.value })} required />
      </label>
      <label>
        Pickup preference
        <input value={form.pickupPreference} onChange={(event) => setForm({ ...form, pickupPreference: event.target.value })} />
      </label>
      <label>
        Description
        <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
      </label>
      {isAdmin && (
        <div className="form-grid">
          <label>
            Status
            <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
              <option value="open">Open</option>
              <option value="matched">Matched</option>
              <option value="fulfilled">Fulfilled</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
          <label>
            Requested by
            <select value={form.requestedBy} onChange={(event) => setForm({ ...form, requestedBy: event.target.value })}>
              <option value="">Current admin</option>
              {users.map((user) => (
                <option value={user._id} key={user._id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </label>
          <label>
            Matched donation
            <select value={form.donation} onChange={(event) => setForm({ ...form, donation: event.target.value })}>
              <option value="">No match</option>
              {donations.map((donation) => (
                <option value={donation._id} key={donation._id}>
                  {donation.title}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <button className="primary-button" type="submit">
        <Plus size={18} />
        {editing ? "Update request" : "Create request"}
      </button>
    </form>
  );
}

function RequestTable({ requests, actions }) {
  if (!requests.length) {
    return <EmptyState text="No requests match this view." />;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Need</th>
            <th>Servings</th>
            <th>Urgency</th>
            <th>Status</th>
            <th>Location</th>
            <th>Owner</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => (
            <tr key={request._id}>
              <td>
                <strong>{request.title}</strong>
                <span>{request.description || "No description"}</span>
              </td>
              <td>{request.servingsNeeded}</td>
              <td><span className={statusClass(request.urgency)}>{request.urgency}</span></td>
              <td><span className={statusClass(request.status)}>{request.status}</span></td>
              <td>{request.location}</td>
              <td>{ownerName(request, "requestedBy")}</td>
              <td>
                <div className="inline-actions">{actions?.(request)}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdminWorkspace({ stats, users, donations, requests, token, refreshData, setNotice }) {
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(blankUser);

  function editUser(user) {
    setEditingUser(user);
    setForm({
      name: user.name || "",
      email: user.email || "",
      password: "",
      role: user.role || "user",
      phone: user.phone || "",
      address: user.address || "",
      isActive: Boolean(user.isActive)
    });
  }

  async function submit(event) {
    event.preventDefault();
    try {
      const body = { ...form };
      if (editingUser && !body.password) {
        delete body.password;
      }
      await api(editingUser ? `/admin/users/${editingUser._id}` : "/admin/users", {
        method: editingUser ? "PUT" : "POST",
        body,
        token
      });
      setNotice(editingUser ? "User updated." : "User created.");
      setEditingUser(null);
      setForm(blankUser);
      await refreshData();
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function deleteUser(id) {
    if (!confirm("Delete this user and related records?")) return;
    try {
      await api(`/admin/users/${id}`, { method: "DELETE", token });
      setNotice("User deleted.");
      await refreshData();
    } catch (error) {
      setNotice(error.message);
    }
  }

  return (
    <section className="admin-grid">
      <div className="stats-row">
        <MetricCard label="Users" value={stats?.users ?? users.length} icon={<Users />} />
        <MetricCard label="Admins" value={stats?.admins ?? 0} icon={<ShieldCheck />} />
        <MetricCard label="Donations" value={stats?.donations ?? donations.length} icon={<PackageCheck />} />
        <MetricCard label="Open requests" value={stats?.openRequests ?? requests.filter((item) => item.status === "open").length} icon={<AlertTriangle />} />
      </div>

      <div className="two-column admin-columns">
        <div className="workspace-panel">
          <div className="section-title">
            <div>
              <p className="eyebrow">User CRUD</p>
              <h2>{editingUser ? "Edit user" : "Create user"}</h2>
            </div>
            {editingUser && (
              <button className="ghost-button" onClick={() => { setEditingUser(null); setForm(blankUser); }}>
                Cancel
              </button>
            )}
          </div>

          <form className="stack-form" onSubmit={submit}>
            <div className="form-grid">
              <label>
                Name
                <input autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              </label>
              <label>
                Email
                <input autoComplete="email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
              </label>
              <label>
                Password
                <input
                  type="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  required={!editingUser}
                  placeholder={editingUser ? "Leave blank to keep current" : ""}
                />
              </label>
              <label>
                Role
                <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
            </div>
            <div className="form-grid">
              <label>
                Phone
                <input autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
              </label>
              <label className="checkbox-label">
                <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
                Active account
              </label>
            </div>
            <label>
              Address
              <textarea autoComplete="street-address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
            </label>
            <button className="primary-button" type="submit">
              <UserPlus size={18} />
              {editingUser ? "Update user" : "Create user"}
            </button>
          </form>
        </div>

        <div className="workspace-panel">
          <div className="section-title">
            <div>
              <p className="eyebrow">Accounts</p>
              <h2>Users and admins</h2>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user._id}>
                    <td><strong>{user.name}</strong></td>
                    <td>{user.email}</td>
                    <td><span className={statusClass(user.role)}>{user.role}</span></td>
                    <td>{user.isActive ? "Active" : "Inactive"}</td>
                    <td>
                      <div className="inline-actions">
                        <button className="icon-button" title="Edit user" onClick={() => editUser(user)}>
                          <Edit3 size={16} />
                        </button>
                        <button className="icon-button danger" title="Delete user" onClick={() => deleteUser(user._id)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="workspace-panel">
        <div className="section-title">
          <div>
            <p className="eyebrow">Admin overview</p>
            <h2>Recent requests</h2>
          </div>
          <BadgeCheck size={22} />
        </div>
        <RequestTable requests={requests.slice(0, 8)} />
      </div>
    </section>
  );
}

function EmptyState({ text }) {
  return (
    <div className="empty-state">
      <ClipboardList size={28} />
      <p>{text}</p>
    </div>
  );
}

export default App;
