"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ccc } from "@ckb-ccc/connector-react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Code2,
  Compass,
  Flame,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Play,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Target,
  Trophy,
  Users,
  Video,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import type { PublicExercise } from "@/lib/types";
import VideoLibrary, { featured as featuredVideo } from "./video-library";
import KnowledgeLibrary from "./knowledge-library";
import SquadDiscussion from "./squad-discussion";
import CkbAiTokenSettings from "./ckb-ai-token-settings";
import ProgressivePath from "./progressive-path";
const Workspace = dynamic(() => import("./workspace"), {
  ssr: false,
  loading: () => <div className="empty">Opening your workspace…</div>,
});
type Module = {
  id: string;
  title: string;
  description: string;
  exercises: PublicExercise[];
  checkpoint: PublicExercise;
  prerequisites: string[];
};
type Profile = {
  id: string;
  alias: string;
  background: string;
  goal: string;
  minutes: number;
  leaderboard: boolean;
  onboarded: boolean;
  xp: number;
  level: number;
  streak: number;
  completed: string[];
  skills: { concept: string; state: string }[];
  next: { exercise: PublicExercise; reason: string };
  badges: string[];
  recent: {
    exercise_id: string;
    passed: boolean;
    assisted: boolean;
    created_at: string;
  }[];
  portfolio: {
    verifiedWork: { exerciseId: string; title: string; mode: string; at: string }[];
    receipts: { network: string; tx_hash: string; block_number: string; value: string | null }[];
  };
};
export async function api(path: string, body?: unknown) {
  const r = await fetch("/api/" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "Request failed");
  return data;
}
const navigation = [
  ["Today", LayoutDashboard],
  ["Learn", BookOpen],
  ["Practice", Target],
  ["Playground", Code2],
  ["Build", Layers],
  ["Community", Users],
] as const;
export default function Platform() {
  // CCC is a wallet custom element: mount only after hydration has supplied its client.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [client] = useState(() => new ccc.ClientPublicTestnet());
  if (!mounted)
    return <main className="empty">Opening your learning space…</main>;
  return (
    <ccc.Provider
      name="CKBuilder"
      hideKhie
      defaultClient={client}
    >
      <Shell />
    </ccc.Provider>
  );
}
function Shell() {
  const { open, disconnect } = ccc.useCcc();
  const signer = ccc.useSigner();
  const [modules, setModules] = useState<Module[]>([]),
    [profile, setProfile] = useState<Profile | null>(null),
    [tab, setTab] = useState("Today"),
    [settingsTab, setSettingsTab] = useState<"AI access" | "Account" | "Sharing" | "Learning">("AI access"),
    [learnTab, setLearnTab] = useState("Learning Path"),
    [communityTab, setCommunityTab] = useState("Leaderboard"),
    [videoTopic, setVideoTopic] = useState("All topics"),
    [exercise, setExercise] = useState<PublicExercise | null>(null),
    [notice, setNotice] = useState(""),
    [menu, setMenu] = useState(false),
    [busy, setBusy] = useState(false),
    [searchOpen, setSearchOpen] = useState(false),
    [search, setSearch] = useState(""),
    [searchCategory, setSearchCategory] = useState("All"),
    [onboard, setOnboard] = useState(false),
    [template, setTemplate] = useState("m1-2"),
    [workspaceDirty, setWorkspaceDirty] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  function canLeave() {
    if (!profile) return true;
    if (
      workspaceDirty &&
      !window.confirm(
        "Your latest edits are not saved. Leave without saving? Cancel to save or export your files.",
      )
    )
      return false;
    return true;
  }
  const account = useRef("");
  const learnTabs = ["Learning Path", "Knowledge", "Videos"];
  const communityTabs = ["Leaderboard", "Squads"];
  const sectionTabs = learnTabs.includes(tab)
    ? learnTabs
    : communityTabs.includes(tab)
      ? communityTabs
      : [];
  const sectionLabel = learnTabs.includes(tab) ? "Learn" : "Community";
  const activeNavigation = learnTabs.includes(tab)
    ? "Learn"
    : communityTabs.includes(tab)
      ? "Community"
      : tab;
  const preview = tab === "Playground";
  const refresh = useCallback(async () => {
    const s = await api("session");
    setProfile(s.profile || null);
    if (s.authenticated) account.current = s.identity;
    return s;
  }, []);
  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);
  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
      } else if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !["INPUT", "TEXTAREA"].includes(
          (event.target as HTMLElement | null)?.tagName || "",
        )
      ) {
        event.preventDefault();
        setSearchOpen(true);
      } else if (event.key === "Escape") {
        setSearchOpen(false);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);
  useEffect(() => {
    api("curriculum")
      .then(setModules)
      .catch((e) => setNotice(e.message));
    refresh().catch((e) => setNotice(e.message));
  }, [refresh]);
  useEffect(() => {
    if (!signer) return;
    let active = true;
    signer
      .getIdentity()
      .then(async (id) => {
        if (active && account.current && account.current !== id) {
          await api("auth/logout", {});
          setProfile(null);
          account.current = "";
          setNotice("Wallet changed. Sign in again to continue.");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [signer]);
  async function login() {
    if (!canLeave()) return;
    if (!signer) {
      await open();
      return;
    }
    setBusy(true);
    try {
      const identity = await signer.getIdentity();
      const ch = await api("auth/challenge", {
        identity,
        signType: signer.signType,
      });
      const signature = await signer.signMessage(ch.message);
      await api("auth/verify", { id: ch.id, signature });
      account.current = identity;
      const s = await refresh();
      setOnboard(!s.profile.onboarded);
      setNotice("Your wallet is verified. Welcome to CKBuilder.");
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    try {
      await api("auth/logout", {});
      await disconnect();
      setProfile(null);
      account.current = "";
    } catch (e) {
      setNotice((e as Error).message);
    }
  }
  function navigate(value: string) {
    if (!canLeave()) return;
    const destination =
      value === "Learn"
        ? learnTab
        : value === "Community"
          ? communityTab
          : value;
    if (learnTabs.includes(value)) setLearnTab(value);
    if (communityTabs.includes(value)) setCommunityTab(value);
    setTab(destination);
    setExercise(null);
    setMenu(false);
    setSearch("");
    setSearchOpen(false);
  }
  function start(e: PublicExercise) {
    if (!canLeave()) return;
    setExercise(e);
    setTab("Practice");
    setSearch("");
    setSearchOpen(false);
  }
  function browseVideos(topic = "All topics") {
    if (!canLeave()) return;
    setVideoTopic(topic);
    setLearnTab("Videos");
    setTab("Videos");
    setExercise(null);
    setMenu(false);
    setSearch("");
    setSearchOpen(false);
  }
  const all = modules.flatMap((m) => [...m.exercises, m.checkpoint]);
  const videoTopics = [
    "Cells & capacity",
    "Transactions",
    "Scripts",
    "CCC",
    "Rust",
  ];
  const query = search.trim().toLowerCase();
  const searchResults = [
    ...modules.map((module) => ({
      kind: "Modules",
      title: module.title,
      detail: module.description,
      action: () => navigate("Learning Path"),
      icon: Layers,
    })),
    ...all.map((item) => ({
      kind: "Lessons",
      title: item.title,
      detail: item.concepts.join(" · "),
      action: () => start(item),
      icon: Code2,
    })),
    {
      kind: "Videos",
      title: featuredVideo.title,
      detail: `${featuredVideo.creator} · ${featuredVideo.topics.join(" · ")}`,
      action: () => browseVideos(featuredVideo.topics[0]),
      icon: Video,
    },
    ...videoTopics.map((topic) => ({
      kind: "Videos",
      title: topic,
      detail: "Topic video shelf",
      action: () => browseVideos(topic),
      icon: Video,
    })),
  ].filter((item) => {
    const categoryMatches =
      searchCategory === "All" || item.kind === searchCategory;
    const queryMatches =
      !query || `${item.title} ${item.detail}`.toLowerCase().includes(query);
    return categoryMatches && queryMatches;
  });
  const completed = profile?.completed || [];
  const next = profile?.next.exercise || modules[0]?.exercises[0];
  return (
    <div className="app-shell">
      <aside
        id="learning-navigation"
        className={"sidebar " + (menu ? "is-open" : "")}
      >
        <button
          className="icon-button mobile-menu nav-close"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        >
          <X size={20} />
        </button>
        <div className="sidebar-brand-row">
          <a className="brand" href="#" onClick={() => navigate("Today")}>
            <span className="brand-mark">
              <Layers size={24} />
            </span>
            CKBuilder<span className="brand-dot">.</span>
          </a>
          <button
            className="sidebar-search icon-button"
            aria-label="Search lessons, topics and videos"
            title="Search · ⌘K"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={19} />
          </button>
        </div>
        <div className="workspace-label">YOUR LEARNING SPACE</div>
        <nav>
          {navigation.map(([name, Icon]) => (
            <button
              key={name}
              className={activeNavigation === name ? "nav-item active" : "nav-item"}
              onClick={() => navigate(name)}
            >
              <Icon size={19} />
              {name}
              {name === "Practice" && <span className="nav-count">60</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="daily-note">
            <span className="mini-icon">
              <Sparkles size={18} />
            </span>
            <strong>A little progress, every day.</strong>
            <p>Understanding is built one good question at a time.</p>
            <button onClick={() => next && start(next)}>
              Find your next challenge <ArrowUpRight size={15} />
            </button>
          </div>
          <div className="network">
            <span /> CKB Testnet{" "}
            <span className="muted">Learning environment</span>
          </div>
          <div className="sidebar-settings">
            <button
              className={tab === "Settings" ? "nav-item active" : "nav-item"}
              onClick={() => navigate("Settings")}
            >
              <Settings2 size={19} />
              Settings
            </button>
          </div>
        </div>
      </aside>
      <main className={"main-shell" + (preview && !exercise ? " playground-shell" : "")}>
        <header className={"topbar" + (preview && !exercise ? " playground-topbar" : "")}>
          <button
            className="icon-button mobile-menu"
            aria-label="Open navigation"
            aria-controls="learning-navigation"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <Menu size={20} />
          </button>
          {preview && !exercise ? (
            <>
              <h1 className="playground-topbar-title">Playground</h1>
              <label className="playground-starter">
                <span>Starter project</span>
                <select
                  value={template}
                  onChange={(event) => {
                    if (canLeave()) setTemplate(event.target.value);
                  }}
                >
                  {all
                    .filter((item) => ["m1-2", "m4-6", "m5-2", "m5-10", "m6-10"].includes(item.id))
                    .map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.title} · {item.language}
                      </option>
                    ))}
                </select>
              </label>
            </>
          ) : (
            <div className="breadcrumb">
              Workspace <ChevronRight size={14} />
              <b>{exercise ? exercise.title : tab}</b>
            </div>
          )}
          <div className="header-actions">
            <button
              className="wallet-button"
              onClick={profile ? () => navigate("Settings") : login}
              disabled={busy}
            >
              <Wallet size={16} />
              {profile
                ? profile.alias
                : busy
                  ? "Verifying…"
                  : signer
                    ? "Sign in with wallet"
                    : "Connect wallet"}
            </button>
          </div>
        </header>
        {notice && (
          <div role="status" className="notice">
            {notice}
            <button
              aria-label="Dismiss notification"
              onClick={() => setNotice("")}
            >
              <X size={15} />
            </button>
          </div>
        )}
        {sectionTabs.length > 0 && (
          <div className="section-tabs" role="tablist" aria-label={`${sectionLabel} sections`}>
            {sectionTabs.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={tab === item}
                className={tab === item ? "section-tab active" : "section-tab"}
                onClick={() => navigate(item)}
              >
                {item}
              </button>
            ))}
          </div>
        )}
        {(tab === "Leaderboard" || tab === "Squads") && <div className="community-bridge">
          <div><b>Ready to build with the wider CKB community?</b><p>Use CKBuilder for practice evidence and study squads, then explore CKBuilders for its builder programme and mentor support.</p></div>
          <a href="https://ckbuilders.dev/" target="_blank" rel="noreferrer">Explore CKBuilders <ArrowUpRight size={15}/></a>
        </div>}
        {exercise ? (
          <Workspace
            key={(profile?.id || "guest") + exercise.id}
            exercise={exercise}
            authenticated={!!profile}
            onProgress={refresh}
            onNotice={setNotice}
            onDirtyChange={setWorkspaceDirty}
            onBrowseVideos={browseVideos}
            onNext={() => {
              refresh().then((s) => {
                if (s.profile) start(s.profile.next.exercise);
                else {
                  const index = all.findIndex((e) => e.id === exercise?.id);
                  if (all[index + 1]) start(all[index + 1]);
                }
              });
            }}
          />
        ) : preview && modules.length ? (
            <Workspace
              key={(profile?.id || "guest") + template}
              exercise={all.find((e) => e.id === template)!}
              playground
              authenticated={!!profile}
              onProgress={refresh}
              onNotice={setNotice}
              onDirtyChange={setWorkspaceDirty}
              onBrowseVideos={browseVideos}
              onNext={() => {}}
            />
        ) : tab === "Videos" ? (
          <VideoLibrary
            topic={videoTopic}
            topics={["All topics", ...videoTopics]}
            onTopic={setVideoTopic}
            onPractice={() => navigate("Practice")}
          />
        ) : tab === "Today" ? (
          <section className="page">
            <div className="page-heading">
              <div>
                <p className="eyebrow">A GOOD DAY TO BUILD SOMETHING</p>
                <h1>
                  {profile
                    ? `Welcome back, ${profile.alias.split(" ")[0]}.`
                    : "Build your understanding."}
                </h1>
                <p className="subtitle">
                  Small challenges. Real code. A deeper understanding of CKB.
                </p>
              </div>
              <span className="pill">
                <span className="green-dot" /> Your own pace
              </span>
            </div>
            <div className="dashboard-grid">
              <div className="dashboard-primary">
                <section className="hero-card">
                  <div className="hero-copy">
                    <span className="tag">
                      <Sparkles size={14} />{" "}
                      {profile ? "YOUR NEXT STEP" : "YOUR JOURNEY STARTS HERE"}
                    </span>
                    <h2>
                      {profile ? next?.title : "A new way to\nthink in cells."}
                    </h2>
                    <p>
                      {profile
                        ? profile.next.reason
                        : "Go from reading about CKB to building with it. Find your starting point, then learn by doing."}
                    </p>
                    <button
                      className="button dark"
                      onClick={() =>
                        profile
                          ? next && start(next)
                          : signer
                            ? login()
                            : next && start(next)
                      }
                    >
                      {profile
                        ? "Continue learning"
                        : "Explore the first lesson"}
                      <ArrowRight size={17} />
                    </button>
                    <span className="hero-foot">
                      {profile
                        ? "Personalized to your progress"
                        : "No setup needed to explore"}{" "}
                      <span>·</span> Foundations → real applications
                    </span>
                  </div>
                  <CellIllustration />
                </section>
                <div className="stats-row">
                  <Stat
                    icon={<Layers />}
                    value={profile ? String(completed.length) : "6"}
                    label={
                      profile
                        ? "Challenges completed"
                        : "Focused learning modules"
                    }
                    sub={
                      profile
                        ? "Every step builds understanding"
                        : "A connected foundation"
                    }
                  />
                  <Stat
                    icon={<Zap />}
                    value={profile ? String(profile.xp) : "60"}
                    label={profile ? "Experience points" : "Hands-on exercises"}
                    sub={
                      profile
                        ? `Level ${profile.level} · keep building`
                        : "Practice, debug, explain"
                    }
                  />
                  <Stat
                    icon={<Flame />}
                    value={profile ? `${profile.streak} days` : "2"}
                    label={profile ? "Practice streak" : "Coding languages"}
                    sub={
                      profile ? "A rhythm worth keeping" : "TypeScript + Rust"
                    }
                  />
                </div>
                <div className="section-heading">
                  <div>
                    <h2>Your learning path</h2>
                    <p>One concept opens the door to the next.</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => navigate("Learning Path")}
                  >
                    View full path <ArrowRight size={15} />
                  </button>
                </div>
                <div className="module-list">
                  {modules.filter((m) => m.id === next?.moduleId).slice(0, 1).map((m) => (
                    <ModuleRow
                      key={m.id}
                      module={m}
                      index={modules.findIndex((item) => item.id === m.id)}
                      completed={completed}
                      onClick={() =>
                        start(
                          m.exercises.find((e) => !completed.includes(e.id)) ||
                            m.checkpoint,
                        )
                      }
                    />
                  ))}
                </div>
              </div>
              <aside className="dashboard-secondary">
                <section className="card daily-card">
                  <div className="card-heading">
                    <span className="eyebrow">TODAY’S FOCUS</span>
                    <Target size={18} />
                  </div>
                  <div className="focus-ring">
                    <div>
                      <strong>
                        {profile?.minutes || 20}
                        <small>min</small>
                      </strong>
                      <span>A little, consistently</span>
                    </div>
                  </div>
                  <h3>
                    {profile
                      ? "Make room for progress."
                      : "Start where you are."}
                  </h3>
                  <p>
                    {profile
                      ? "A new idea, a few reps, and a moment to reflect."
                      : "Your background matters. A quick diagnostic helps us find the right first challenge."}
                  </p>
                  <button
                    className="button outlined full"
                    onClick={() => (profile ? setOnboard(true) : login())}
                  >
                    {profile
                      ? "Adjust my learning goal"
                      : "Personalize my path"}
                    <ArrowRight size={16} />
                  </button>
                </section>
                <section className="card practice-card">
                  <span className="small-symbol">
                    <Code2 size={22} />
                  </span>
                  <p className="eyebrow">LESS READING. MORE BUILDING.</p>
                  <h3>Make the concept click.</h3>
                  <p>
                    Write code, inspect a cell, and test your thinking right in
                    your browser.
                  </p>
                  <button
                    className="text-button"
                    onClick={() => navigate("Playground")}
                  >
                    Open playground <ArrowUpRight size={16} />
                  </button>
                </section>
                <section className="squad-teaser">
                  <div className="avatar-stack">
                    <span>A</span>
                    <span>B</span>
                    <span>
                      <Plus size={14} />
                    </span>
                  </div>
                  <h3>Better with builders.</h3>
                  <p>Bring your people. Share a goal. Keep each other going.</p>
                  <button
                    className="text-button"
                    onClick={() => navigate("Squads")}
                  >
                    Explore study squads <ArrowRight size={15} />
                  </button>
                </section>
              </aside>
            </div>
            <footer className="page-footer">
              Built around practice. Grounded in CKB.
              <span>Learn something. Build something.</span>
            </footer>
          </section>
        ) : tab === "Learning Path" || tab === "Practice" ? (
          <ProgressivePath key={tab} modules={modules} completed={completed} next={next} practice={tab === "Practice"} start={start} />
        ) : tab === "Build" ? (
          <CounterJourney exercises={all} profile={profile} start={start} login={login} />
        ) : tab === "Knowledge" ? (
          <KnowledgeLibrary />
        ) : tab === "Leaderboard" ? (
          <Leaderboard />
        ) : tab === "Squads" ? (
          <Squads profile={profile} notify={setNotice} login={login} exercises={modules.flatMap((m)=>[...m.exercises,m.checkpoint])} />
        ) : tab === "Settings" ? (
          <section className="page settings-page">
            <p className="eyebrow">YOUR SPACE</p>
            <h1>Settings</h1>
            <p className="settings-intro">Manage your AI access, account, and what others can see.</p>
            <div className="settings-tabs" role="tablist" aria-label="Settings sections">
              {(["AI access", "Account", "Sharing", "Learning"] as const).map((item) => (
                <button
                  key={item}
                  id={`settings-tab-${item.toLowerCase().replace(" ", "-")}`}
                  role="tab"
                  aria-selected={settingsTab === item}
                  aria-controls="settings-panel"
                  tabIndex={settingsTab === item ? 0 : -1}
                  className={settingsTab === item ? "settings-tab active" : "settings-tab"}
                  onClick={() => setSettingsTab(item)}
                  onKeyDown={(event) => {
                    const tabs = ["AI access", "Account", "Sharing", "Learning"] as const;
                    const index = tabs.indexOf(item);
                    const nextIndex = event.key === "ArrowRight" ? (index + 1) % tabs.length : event.key === "ArrowLeft" ? (index - 1 + tabs.length) % tabs.length : null;
                    if (nextIndex !== null) {
                      event.preventDefault();
                      setSettingsTab(tabs[nextIndex]);
                      document.getElementById(`settings-tab-${tabs[nextIndex].toLowerCase().replace(" ", "-")}`)?.focus();
                    }
                  }}
                >
                  {item}
                </button>
              ))}
            </div>
            <div id="settings-panel" className="settings-panel" role="tabpanel" aria-labelledby={`settings-tab-${settingsTab.toLowerCase().replace(" ", "-")}`}>
              {settingsTab === "AI access" ? (
                <CkbAiTokenSettings notify={setNotice} />
              ) : settingsTab === "Account" ? profile ? (
                <div className="settings-account-grid">
                  <section className="card settings-identity">
                    <span className="profile-avatar">{profile.alias[0]}</span>
                    <h2>{profile.alias}</h2>
                    <p>Level {profile.level} · {profile.xp} XP</p>
                    <button className="text-button" onClick={logout}><LogOut size={15} /> Sign out</button>
                  </section>
                  <section className="card settings-form-card">
                    <p className="eyebrow">ACCOUNT</p>
                    <h2>Display name</h2>
                    <p>This name appears on your learning profile.</p>
                    <ProfileForm profile={profile} save={async (p) => { await api("profile", p); await refresh(); setNotice("Profile updated."); }} />
                  </section>
                  <Portfolio profile={profile} />
                </div>
              ) : <ConnectEmpty login={login} /> : settingsTab === "Sharing" ? profile ? (
                <section className="card settings-form-card">
                  <p className="eyebrow">PRIVACY & SHARING</p>
                  <h2>Leaderboard visibility</h2>
                  <p>Choose whether your alias appears in public rankings.</p>
                  <SharingForm profile={profile} save={async (p) => { await api("profile", p); await refresh(); setNotice("Sharing preference updated."); }} />
                </section>
              ) : <ConnectEmpty login={login} /> : profile ? (
                <SkillEvidence profile={profile} next={next} start={start} />
              ) : <ConnectEmpty login={login} />}
            </div>
          </section>
        ) : null}
      </main>
      {searchOpen && (
        <div
          className="search-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSearchOpen(false);
          }}
        >
          <section
            className="search-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Search CKBuilder"
          >
            <div className="search-modal-input">
              <Search size={19} aria-hidden="true" />
              <input
                ref={searchInput}
                aria-label="Search lessons, topics and videos"
                placeholder="Search lessons, topics and videos…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <kbd>ESC</kbd>
              <button
                className="search-modal-close"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
              >
                <X size={17} />
              </button>
            </div>
            <div className="search-categories" aria-label="Search categories">
              {["All", "Lessons", "Videos", "Modules"].map((category) => (
                <button
                  key={category}
                  className={searchCategory === category ? "active" : ""}
                  aria-pressed={searchCategory === category}
                  onClick={() => setSearchCategory(category)}
                >
                  {category}
                </button>
              ))}
              <span className="search-shortcut">⌘ K</span>
            </div>
            <div className="search-results" aria-label="Search results">
              {searchResults.length ? (
                searchResults.slice(0, 12).map((result, index) => {
                  const ResultIcon = result.icon;
                  return (
                    <button
                      className="search-result"
                      key={`${result.kind}-${result.title}-${index}`}
                      onClick={result.action}
                    >
                      <span className="search-result-icon">
                        <ResultIcon size={17} />
                      </span>
                      <span className="search-result-copy">
                        <span>{result.title}</span>
                        <small>{result.detail}</small>
                      </span>
                      <span className="search-result-kind">{result.kind}</span>
                      <ArrowRight size={16} />
                    </button>
                  );
                })
              ) : (
                <div className="search-no-results">
                  <Search size={20} />
                  <span>No results for “{search}”</span>
                  <small>
                    Try a concept like cells, capacity, Rust or transactions.
                  </small>
                </div>
              )}
            </div>
            <footer className="search-modal-footer">
              <span>Search lessons, modules and video topics</span>
              <span>
                <kbd>ESC</kbd> Close search
              </span>
            </footer>
          </section>
        </div>
      )}
      {onboard && profile && (
        <Onboarding
          profile={profile}
          close={() => setOnboard(false)}
          complete={async (p) => {
            await api("profile", { ...(p as object), onboarded: true });
            const s = await refresh();
            setOnboard(false);
            start(s.profile.next.exercise);
            setNotice(s.profile.next.reason);
          }}
        />
      )}
    </div>
  );
}
function CellIllustration() {
  return (
    <div
      className="cell-illustration"
      aria-label="Cells connect through a transaction"
    >
      <div className="orbit orbit-one" />
      <div className="orbit orbit-two" />
      <div className="illustration-label top">INPUT CELL</div>
      <div className="cell-block back">
        <span>capacity</span>
        <b>61 CKB</b>
        <i>lock · data</i>
      </div>
      <div className="transfer-arrow">
        <ArrowUpRight size={25} />
      </div>
      <div className="cell-block front">
        <span>NEW POSSIBILITIES</span>
        <Layers size={37} />
        <i>your next idea</i>
      </div>
      <div className="floating-chip">
        <span /> live cell
      </div>
      <div className="dot-grid">
        ······
        <br />
        ······
        <br />
        ······
      </div>
    </div>
  );
}
function Stat({
  icon,
  value,
  label,
  sub,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  sub: string;
}) {
  return (
    <div className="stat">
      <span className="stat-icon">{icon}</span>
      <strong>{value}</strong>
      <b>{label}</b>
      <small>{sub}</small>
    </div>
  );
}
function ModuleRow({
  module: m,
  index,
  completed,
  onClick,
}: {
  module: Module;
  index: number;
  completed: string[];
  onClick: () => void;
}) {
  const n = m.exercises.filter((e) => completed.includes(e.id)).length;
  return (
    <button className="module-row" onClick={onClick}>
      <span className={"module-number tone-" + index}>
        {String(index + 1).padStart(2, "0")}
      </span>
      <div>
        <span className="eyebrow">
          MODULE {index + 1} <span>·</span> 10 CHALLENGES
        </span>
        <h3>{m.title}</h3>
        <p>{m.description}</p>
      </div>
      <div className="module-progress">
        <small>{n}/10</small>
        <div>
          <span style={{ width: n * 10 + "%" }} />
        </div>
      </div>
      <ChevronRight size={19} />
    </button>
  );
}
const counterMilestones = [
  ["m1-2", "Price the counter cell", "Measure occupied capacity before a transaction can fund its output."],
  ["m2-11", "Balance the transaction", "Account for inputs, outputs, change and fees."],
  ["m4-11", "Construct with CCC", "Build an SDK transaction object without putting keys in source."],
  ["m5-10", "Validate in CKB-VM", "Compile and test the Rust type script against valid and invalid transitions."],
  ["m6-11", "Finish the counter", "Grade the application rule, then commit the counter on devnet. Testnet is optional."],
] as const;
function CounterJourney({exercises,profile,start,login}:{exercises:PublicExercise[];profile:Profile|null;start:(exercise:PublicExercise)=>void;login:()=>void}) {
  return <section className="page counter-journey">
    <p className="eyebrow">BUILD ONE COMPLETE THING</p>
    <h1>Ship a CKB counter</h1>
    <p className="subtitle">Start with a cell and finish with independently checked code and a committed local chain artifact. Each step creates evidence for your portfolio.</p>
    <div className="journey-steps">{counterMilestones.map(([id,title,description],index)=>{
      const exercise=exercises.find((item)=>item.id===id);
      if (!exercise) return null;
      const done=Boolean(profile?.completed.includes(id));
      const independent=Boolean(profile?.portfolio?.verifiedWork.some((item)=>item.exerciseId===id));
      const committed=id==="m6-11" && Boolean(profile?.portfolio?.receipts.some((item)=>item.network==="devnet" && item.value && BigInt(item.value)>0n));
      return <section className="card journey-step" key={id}>
        <span className="pill">{committed ? "Devnet artifact committed" : independent ? id==="m6-11" ? "Code independently verified" : "Independently verified" : done ? "Completed · revisit independently" : `Step ${index+1} of ${counterMilestones.length}`}</span>
        <h2>{title}</h2><p>{description}</p>
        <button className="button outlined" onClick={()=>start(exercise)}>{done?"Revisit":"Open challenge"}<ArrowRight size={15}/></button>
      </section>;
    })}</div>
    {!profile && <p className="help">You can explore and save code in this browser first. <button className="text-button" onClick={login}>Sign in for verification and a persistent portfolio</button></p>}
    {profile && <Portfolio profile={profile} />}
  </section>;
}
function Portfolio({profile}:{profile:Profile}) {
  const verified=profile.portfolio?.verifiedWork || [];
  const receipts=profile.portfolio?.receipts || [];
  return <section className="card portfolio" aria-labelledby="portfolio-title">
    <p className="eyebrow">CAPABILITY EVIDENCE</p><h2 id="portfolio-title">Your build portfolio</h2>
    <p>Verified work and committed receipts. XP and badges are separate from this record.</p>
    {verified.length ? <ul>{verified.slice().reverse().slice(0,12).map((item)=><li key={item.exerciseId}><b>{item.title}</b><span>{item.mode === "CKB-VM validation" ? "CKB-VM verification" : item.mode === "Host Rust execution" ? "Native Rust verification" : item.mode === "TypeScript execution" ? "Isolated TypeScript verification" : "Objective check"}</span></li>)}</ul> : <p className="help">Submit an independent challenge to add your first verified capability.</p>}
    {receipts.length > 0 && <><h3>Committed chain artifacts</h3><ul>{receipts.map((item)=><li key={item.tx_hash}><b>{item.network} · block {item.block_number}</b><code>{item.tx_hash}</code>{item.value && <span>Counter value {item.value}</span>}</li>)}</ul></>}
  </section>;
}
function SkillEvidence({profile,next,start}:{profile:Profile;next?:PublicExercise;start:(exercise:PublicExercise)=>void}) {
  const priority=(state:string)=>state==="review due"?0:state==="practicing"?1:state==="new"?2:3;
  const ranked=[...profile.skills].sort((a,b)=>priority(a.state)-priority(b.state));
  const focus=ranked.slice(0,3);
  const demonstrated=profile.skills.filter((skill)=>skill.state==="demonstrated").length;
  return <section className="card skill-evidence">
    <p className="eyebrow">SKILL EVIDENCE</p><h2>{focus.length?"What to strengthen next":"Build your first skill"}</h2>
    <p>{demonstrated} demonstrated · {profile.skills.length-demonstrated} still growing</p>
    {next && <button className="skill-next" onClick={()=>start(next)}><span><small>YOUR NEXT STEP</small><strong>{next.title}</strong></span><ArrowRight size={18}/></button>}
    {focus.map((skill)=><div className="skill-row" key={skill.concept}><span>{skill.concept}</span><span className={"skill-state "+skill.state.replace(" ","-")}>{skill.state}</span></div>)}
    {profile.skills.length>focus.length && <details className="progress-details"><summary>See all {profile.skills.length} skills</summary><div>{ranked.slice(3).map((skill)=><div className="skill-row" key={skill.concept}><span>{skill.concept}</span><span className={"skill-state "+skill.state.replace(" ","-")}>{skill.state}</span></div>)}</div></details>}
    <details className="progress-details"><summary>Badges · {profile.badges.length}</summary><div className="badge-list">{profile.badges.length?profile.badges.map((badge)=><span className="pill" key={badge}><Trophy size={14}/>{badge}</span>):<p>Your first badge is a challenge away.</p>}</div></details>
  </section>;
}
function ConnectEmpty({ login }: { login: () => void }) {
  return (
    <div className="empty card">
      <Wallet size={32} />
      <h2>A home for your progress.</h2>
      <p>
        Connect a CKB wallet and sign a message to save your work. No funds
        required.
      </p>
      <button className="button dark" onClick={login}>
        Connect wallet <ArrowRight size={16} />
      </button>
    </div>
  );
}
function ProfileForm({
  profile,
  save,
}: {
  profile: Profile;
  save: (p: unknown) => Promise<void>;
}) {
  const [alias, setAlias] = useState(profile.alias),
    [error, setError] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await save({ alias });
        } catch (e) {
          setError((e as Error).message);
        }
      }}
    >
      <label>
        Display name
        <input
          value={alias}
          onChange={(e) => setAlias(e.target.value)}
          minLength={2}
          maxLength={40}
        />
      </label>
      <button className="button dark">Save display name</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
function SharingForm({ profile, save }: { profile: Profile; save: (p: unknown) => Promise<void> }) {
  const [publicBoard, setPublicBoard] = useState(profile.leaderboard);
  const [error, setError] = useState("");
  return <form onSubmit={async (event) => {
    event.preventDefault();
    try { await save({ leaderboard: publicBoard }); } catch (cause) { setError((cause as Error).message); }
  }}>
    <label className="check-label">
      <input type="checkbox" checked={publicBoard} onChange={(event) => setPublicBoard(event.target.checked)} />
      Show my alias on public leaderboards
    </label>
    <p className="help">Your wallet address is never shown on the leaderboard.</p>
    <button className="button dark">Save sharing preference</button>
    {error && <p role="alert">{error}</p>}
  </form>;
}
function Onboarding({
  profile,
  close,
  complete,
}: {
  profile: Profile;
  close: () => void;
  complete: (p: unknown) => Promise<void>;
}) {
  const backgrounds = [
    "Web development",
    "Ethereum",
    "Solana",
    "Bitcoin",
    "CKB",
  ];
  const goals = [
    "Build my first CKB application",
    "Write and understand CKB scripts",
    "Move an existing idea to CKB",
  ];
  const times = [10, 20, 30, 60];
  const initialBackground = !profile.background
    ? backgrounds[0]
    : backgrounds.includes(profile.background)
      ? profile.background
      : "Other";
  const initialGoal = !profile.goal
    ? goals[0]
    : goals.includes(profile.goal)
      ? profile.goal
      : "Other";
  const initialMinutes = times.includes(profile.minutes) ? profile.minutes : 20;
  const [step, setStep] = useState(0),
    [background, setBackground] = useState(initialBackground),
    [customBackground, setCustomBackground] = useState(
      initialBackground === "Other" ? profile.background || "" : "",
    ),
    [goal, setGoal] = useState(initialGoal),
    [customGoal, setCustomGoal] = useState(
      initialGoal === "Other" ? profile.goal || "" : "",
    ),
    [minutes, setMinutes] = useState(initialMinutes),
    [useCustomMinutes, setUseCustomMinutes] = useState(
      !times.includes(profile.minutes),
    ),
    [customMinutes, setCustomMinutes] = useState(
      times.includes(profile.minutes) ? "" : String(profile.minutes),
    ),
    [error, setError] = useState("");

  const options = (
    values: (string | number)[],
    selected: string | number,
    choose: (value: string) => void,
  ) => (
    <div
      className="onboarding-options"
      role="radiogroup"
      aria-labelledby="onboarding-prompt"
    >
      {[...values.map(String), "Other"].map((value) => (
        <label className="onboarding-option" key={value}>
          <input
            type="radio"
            name={`onboarding-${step}`}
            value={value}
            checked={selected === value}
            onChange={() => choose(value)}
          />
          <span>{value === "Other" ? "Other / fill in the gap" : value}</span>
        </label>
      ))}
    </div>
  );

  return (
    <div className="modal-backdrop">
      <section
        className="modal onboarding-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
      >
        <button
          aria-label="Close setup"
          className="modal-close icon-button"
          onClick={close}
          type="button"
        >
          <X />
        </button>
        <span className="small-symbol">
          <Compass />
        </span>
        <p className="eyebrow">LET’S FIND YOUR STARTING POINT</p>
        <div
          className="onboarding-progress"
          aria-label={`Step ${step + 1} of 3`}
        >
          <span>STEP {String(step + 1).padStart(2, "0")} OF 03</span>
          <div className="onboarding-progress-track">
            {[0, 1, 2].map((index) => (
              <span className={index <= step ? "active" : ""} key={index} />
            ))}
          </div>
        </div>
        <h2 id="onboarding-title">A path that starts with you.</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            if (
              step === 0 &&
              background === "Other" &&
              !customBackground.trim()
            ) {
              setError("Tell us a little about your background to continue.");
              return;
            }
            if (step === 1 && goal === "Other" && !customGoal.trim()) {
              setError("Tell us what you want to learn or build.");
              return;
            }
            if (step < 2) {
              setStep(step + 1);
              return;
            }
            const chosenMinutes = useCustomMinutes
              ? Number(customMinutes)
              : minutes;
            if (
              !Number.isInteger(chosenMinutes) ||
              chosenMinutes < 5 ||
              chosenMinutes > 120
            ) {
              setError("Choose 5–120 minutes for your daily practice time.");
              return;
            }
            try {
              await complete({
                background:
                  background === "Other" ? customBackground.trim() : background,
                goal: goal === "Other" ? customGoal.trim() : goal,
                minutes: chosenMinutes,
              });
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          {step === 0 ? (
            <>
              <h3>What brings you here?</h3>
              <p className="onboarding-prompt" id="onboarding-prompt">
                Which experience should we build on?
              </p>
              {options(backgrounds, background, setBackground)}
              {background === "Other" && (
                <label className="onboarding-custom-answer">
                  Your background
                  <input
                    autoFocus
                    maxLength={120}
                    placeholder="For example, I’m new to blockchain…"
                    value={customBackground}
                    onChange={(e) => setCustomBackground(e.target.value)}
                  />
                </label>
              )}
            </>
          ) : step === 1 ? (
            <>
              <h3>What do you want to do?</h3>
              <p className="onboarding-prompt" id="onboarding-prompt">
                We’ll use this to shape your learning path.
              </p>
              {options(goals, goal, setGoal)}
              {goal === "Other" && (
                <label className="onboarding-custom-answer">
                  Your goal
                  <input
                    autoFocus
                    maxLength={120}
                    placeholder="Describe what you want to learn or build…"
                    value={customGoal}
                    onChange={(e) => setCustomGoal(e.target.value)}
                  />
                </label>
              )}
            </>
          ) : (
            <>
              <h3>How much time feels right?</h3>
              <p className="onboarding-prompt" id="onboarding-prompt">
                A steady routine beats a long session.
              </p>
              {options(
                times,
                useCustomMinutes ? "Other" : String(minutes),
                (value) => {
                  if (value === "Other") {
                    setUseCustomMinutes(true);
                  } else {
                    setMinutes(Number(value));
                    setUseCustomMinutes(false);
                  }
                },
              )}
              {useCustomMinutes && (
                <label className="onboarding-custom-answer">
                  Minutes per day
                  <input
                    className="onboarding-custom-time"
                    type="number"
                    min={5}
                    max={120}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                  />
                </label>
              )}
            </>
          )}
          <p className="help onboarding-help">
            {step === 2
              ? "You can change your goal and practice time later in Profile."
              : "Choose a suggested answer or tell us in your own words."}
          </p>
          {error && (
            <p className="onboarding-error" role="alert">
              {error}
            </p>
          )}
          <div className="onboarding-actions">
            {step > 0 && (
              <button
                className="button outlined"
                onClick={() => {
                  setError("");
                  setStep(step - 1);
                }}
                type="button"
              >
                Back
              </button>
            )}
            <button className="button dark full" type="submit">
              {step === 2 ? "Find my starting point" : "Continue"}{" "}
              <ArrowRight size={17} />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
function Leaderboard() {
  const [showAll, setShowAll] = useState(false);
  const [period, setPeriod] = useState("week"),
    [rows, setRows] = useState<{ id: string; alias: string; xp: number }[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    api("leaderboard?period=" + period)
      .then(setRows)
      .catch((e) => setError(e.message));
  }, [period]);
  return (
    <section className="page">
      <p className="eyebrow">PROGRESS WORTH CELEBRATING</p>
      <h1>Keep good company.</h1>
      <p className="subtitle">
        Verified practice. Shared momentum. Every builder starts somewhere.
      </p>
      <div className="segmented">
        <button
          className={period === "week" ? "selected" : ""}
          onClick={() => {setPeriod("week");setShowAll(false);}}
        >
          This week
        </button>
        <button
          className={period === "all" ? "selected" : ""}
          onClick={() => {setPeriod("all");setShowAll(false);}}
        >
          All time
        </button>
      </div>
      <div className="card leaderboard">
        <div className="table-heading">
          <span>RANK</span>
          <span>BUILDER</span>
          <span>XP</span>
        </div>
        {rows.length ? (
          (showAll ? rows : rows.slice(0, 5)).map((r, i) => (
            <div className="leader-row" key={r.id}>
              <b>{String(i + 1).padStart(2, "0")}</b>
              <span>
                <span className="avatar">{r.alias[0]}</span>
                {r.alias}
              </span>
              <strong>
                {r.xp.toLocaleString()} <Zap size={14} />
              </strong>
            </div>
          ))
        ) : (
          <div className="empty">
            <Trophy size={34} />
            <h3>The first chapter is yours.</h3>
            <p>Opt in from your profile and earn your first verified XP.</p>
          </div>
        )}
      </div>
      {rows.length > 5 && <button className="text-button list-reveal" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>{showAll ? "Show top five" : `Show all ${rows.length} builders`}</button>}
      <p className="help">
        Weekly scores reset Monday at 00:00 UTC. Rankings represent
        wallet-linked accounts, not verified unique people.
      </p>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
function Squads({
  profile,
  notify,
  login,
  exercises,
}: {
  profile: Profile | null;
  notify: (s: string) => void;
  login: () => void;
  exercises: PublicExercise[];
}) {
  const [squads, setSquads] = useState<any[]>([]),
    [name, setName] = useState(""),
    [invite, setInvite] = useState(""),
    [created, setCreated] = useState(""),
    [reflection, setReflection] = useState<Record<string, string>>({});
  const load = useCallback(() => {
    if (profile)
      api("squads")
        .then(setSquads)
        .catch((e) => notify(e.message));
  }, [profile, notify]);
  useEffect(load, [load]);
  async function action(path: string, body: unknown) {
    try {
      const r = await api("squads/" + path, body);
      if (r.invite) setCreated(r.invite);
      load();
    } catch (e) {
      notify((e as Error).message);
    }
  }
  return (
    <section className="page">
      <p className="eyebrow">BUILD A LITTLE MOMENTUM, TOGETHER</p>
      <h1>Find your study squad.</h1>
      <p className="subtitle">
        Up to eight builders. One shared goal. Room to learn at your own pace.
      </p>
      {!profile ? (
        <ConnectEmpty login={login} />
      ) : (
        <>
          <div className="squad-forms">
            <form
              className="card"
              onSubmit={(e) => {
                e.preventDefault();
                action("create", { name, weeklyGoal: 5 });
              }}
            >
              <h3>Start a squad</h3>
              <p>Set a weekly goal of five completed challenges per member.</p>
              <input
                aria-label="Squad name"
                placeholder="e.g. Cell explorers"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button className="button dark">
                Create squad <Plus size={16} />
              </button>
            </form>
            <form
              className="card"
              onSubmit={(e) => {
                e.preventDefault();
                action("join", { invite });
              }}
            >
              <h3>Join your people</h3>
              <p>Have an invitation? Paste the private invite code.</p>
              <input
                aria-label="Invite code"
                value={invite}
                onChange={(e) => setInvite(e.target.value)}
                placeholder="Your squad invite code"
                required
              />
              <button className="button outlined">
                Join squad <ArrowRight size={16} />
              </button>
            </form>
          </div>
          {created && (
            <div className="notice invite-code">
              Share this invite privately: <code>{created}</code>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(created);
                  notify("Invite copied.");
                }}
              >
                Copy
              </button>
            </div>
          )}
          {squads.map((s) => (
            <section className="card squad-detail" key={s.id}>
              <div className="section-heading">
                <div>
                  <p className="eyebrow">
                    {s.members.length}/8 BUILDERS · {s.weekly_goal} CHALLENGES /
                    WEEK
                  </p>
                  <h2>{s.name}</h2>
                </div>
                <Users size={25} />
              </div>
              <details className="squad-expand">
                <summary>Open squad space · {s.members.length} members · discussion and weekly goal</summary>
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={s.share_progress}
                  onChange={(e) =>
                    action("visibility", {
                      squadId: s.id,
                      share: e.target.checked,
                    })
                  }
                />{" "}
                Share my XP and weekly progress with this squad
              </label>
              {[...s.members]
                .sort((a, b) => (b.xp || 0) - (a.xp || 0))
                .map((m) => (
                  <div className="leader-row" key={m.id}>
                    <span className="avatar">{m.alias[0]}</span>
                    <span>
                      {m.alias}
                      <small>
                        {m.weekly_completed === null
                          ? "Progress is private"
                          : `${m.weekly_completed}/${s.weekly_goal} this week`}
                      </small>
                    </span>
                    <strong>{m.xp === null ? "Private" : `${m.xp} XP`}</strong>
                    {s.owner_id === profile.id && m.id !== profile.id && (
                      <button
                        className="text-button"
                        onClick={() =>
                          action("remove", { squadId: s.id, userId: m.id })
                        }
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              <SquadDiscussion squadId={s.id} exercises={exercises} notify={notify} />
              <h3>This week, something clicked.</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  action("reflect", {
                    squadId: s.id,
                    body: reflection[s.id] || "",
                  });
                  setReflection({ ...reflection, [s.id]: "" });
                }}
              >
                <textarea
                  aria-label="Weekly reflection"
                  placeholder="Share one thing you understand better now…"
                  minLength={3}
                  maxLength={2000}
                  required
                  value={reflection[s.id] || ""}
                  onChange={(e) =>
                    setReflection({ ...reflection, [s.id]: e.target.value })
                  }
                />
                <button className="button outlined">Share reflection</button>
              </form>
              {s.reflections.map((r: any) => (
                <blockquote key={r.id}>
                  <b>{r.alias}</b>
                  <p>{r.body}</p>
                </blockquote>
              ))}
              <button
                className="text-button"
                onClick={() => {
                  const body = window.prompt(
                    "Describe the problem for the platform operator:",
                  );
                  if (body) action("report", { squadId: s.id, body });
                }}
              >
                Report a problem
              </button>
              </details>
            </section>
          ))}
        </>
      )}
    </section>
  );
}
