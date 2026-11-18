import React, { useEffect, useMemo, useState } from "react";
import {
  Activity, Award, BarChart3, Bell, CalendarDays, ChevronRight, CircleHelp,
  Coins, Crown, Dumbbell, Gamepad2, Home, Menu, Play, Plus, Search,
  Settings, Shield, ShoppingBag, Star, Trophy, Users, X, Zap
} from "lucide-react";

const TEAMS = [
  { name: "Las Vegas Vipers", short: "LVV", color: "#b6f34a", rating: 88, record: "12-3" },
  { name: "New York Empire", short: "NYE", color: "#65a8ff", rating: 91, record: "11-4" },
  { name: "Los Angeles Waves", short: "LAW", color: "#d48cff", rating: 86, record: "10-5" },
  { name: "Chicago Foundry", short: "CHF", color: "#ff795e", rating: 84, record: "9-6" },
  { name: "Miami Vice", short: "MIA", color: "#ff6eae", rating: 89, record: "9-6" },
  { name: "Seattle Summit", short: "SEA", color: "#65dfc0", rating: 82, record: "8-7" },
  { name: "Atlanta Flight", short: "ATL", color: "#f6bf54", rating: 85, record: "7-8" },
  { name: "Boston Harbor", short: "BOS", color: "#8bd58b", rating: 87, record: "6-9" }
];

const PLAYERS = [
  { name: "Jalen Cross", pos: "PG", ovr: 94, archetype: "3-Level Shot Creator", team: "LVV", color: "#b6f34a" },
  { name: "Marcus Vale", pos: "SG", ovr: 91, archetype: "Two-Way Scorer", team: "NYE", color: "#65a8ff" },
  { name: "Darius King", pos: "SF", ovr: 89, archetype: "Inside-Out Wing", team: "MIA", color: "#ff6eae" },
  { name: "Andre Bishop", pos: "PF", ovr: 87, archetype: "Glass Cleaner", team: "CHF", color: "#ff795e" },
  { name: "Malik Stone", pos: "C", ovr: 90, archetype: "Paint Beast", team: "LAW", color: "#d48cff" },
  { name: "KJ Rivers", pos: "PG", ovr: 86, archetype: "Playmaking Guard", team: "SEA", color: "#65dfc0" },
  { name: "Trey Monroe", pos: "SG", ovr: 85, archetype: "Sharpshooter", team: "ATL", color: "#f6bf54" },
  { name: "Camden Brooks", pos: "SF", ovr: 88, archetype: "Lockdown Defender", team: "BOS", color: "#8bd58b" }
];

const initialState = {
  player: { name: "Rookie", position: "PG", archetype: "Shot Creator", overall: 68, level: 1, xp: 0, coins: 1200, team: "Las Vegas Vipers" },
  myTeam: ["Jalen Cross", "Marcus Vale", "Darius King", "Andre Bishop", "Malik Stone"],
  collection: ["Jalen Cross", "Marcus Vale", "Darius King", "Andre Bishop", "Malik Stone", "KJ Rivers"],
  wins: 0, losses: 0, seasonGame: 1, played: []
};

function loadState() {
  try { return { ...initialState, ...JSON.parse(localStorage.getItem("courtside-save") || "{}") }; }
  catch { return initialState; }
}

const navItems = [
  ["Home", Home], ["MyCAREER", Activity], ["MyTEAM", Users],
  ["Season", CalendarDays], ["Play Now", Gamepad2]
];

function Brand() {
  return <div className="brand"><div className="brand-mark">C</div><div><b>COURTSIDE</b><span>BASKETBALL</span></div></div>;
}

function Rating({ value }) {
  return <span className={`rating ${value >= 90 ? "elite" : value >= 85 ? "good" : ""}`}>{value}</span>;
}

function PlayerCard({ player, onAdd, owned, compact = false }) {
  return <div className={`player-card ${compact ? "compact" : ""}`}>
    <div className="player-art" style={{ "--accent": player.color }}>
      <span className="card-pos">{player.pos}</span><span className="card-ovr">{player.ovr}</span>
      <div className="silhouette"><div className="head"/><div className="body"/><div className="legs"/></div>
      <span className="card-team">{player.team}</span>
    </div>
    <div className="player-info"><b>{player.name}</b><span>{player.archetype}</span></div>
    {onAdd && <button className="small-btn" onClick={() => onAdd(player.name)} disabled={owned}>{owned ? "IN LINEUP" : "ADD TO TEAM"}</button>}
  </div>;
}

function App() {
  const [data, setData] = useState(loadState);
  const [page, setPage] = useState("Home");
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState("");
  const [gameResult, setGameResult] = useState(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [draftName, setDraftName] = useState(data.player.name);
  const [draftPosition, setDraftPosition] = useState(data.player.position);
  const [draftArchetype, setDraftArchetype] = useState(data.player.archetype);

  useEffect(() => { localStorage.setItem("courtside-save", JSON.stringify(data)); }, [data]);

  const showNotice = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  };

  const playGame = (mode = "season") => {
    const won = Math.random() > 0.43;
    const userScore = won ? 101 + Math.floor(Math.random() * 22) : 88 + Math.floor(Math.random() * 14);
    const oppScore = won ? userScore - (4 + Math.floor(Math.random() * 15)) : userScore + (3 + Math.floor(Math.random() * 13));
    const opponent = TEAMS[Math.floor(Math.random() * TEAMS.length)];
    const xp = won ? 280 : 160;
    setData(old => ({
      ...old,
      wins: old.wins + (won && mode === "season" ? 1 : 0),
      losses: old.losses + (!won && mode === "season" ? 1 : 0),
      seasonGame: old.seasonGame + (mode === "season" ? 1 : 0),
      player: { ...old.player, xp: old.player.xp + xp, coins: old.player.coins + (won ? 180 : 90) },
      played: [{ opponent: opponent.name, userScore, oppScore, won, mode }, ...old.played].slice(0, 8)
    }));
    setGameResult({ won, userScore, oppScore, opponent: opponent.name, xp, mode });
  };

  const addPlayer = (name) => {
    if (data.myTeam.includes(name)) return;
    if (data.myTeam.length >= 5) return showNotice("Your lineup is full. Remove a player first.");
    setData(old => ({ ...old, myTeam: [...old.myTeam, name] }));
    showNotice(`${name} added to your lineup`);
  };

  const removePlayer = (name) => setData(old => ({ ...old, myTeam: old.myTeam.filter(p => p !== name) }));

  const upgrade = () => {
    if (data.player.coins < 300) return showNotice("Not enough VC. Play games to earn more.");
    if (data.player.overall >= 99) return showNotice("You're already at the max overall.");
    setData(old => ({ ...old, player: { ...old.player, overall: Math.min(99, old.player.overall + 1), coins: old.player.coins - 300 } }));
    showNotice("Attribute upgraded · +1 OVR");
  };

  const savePlayer = () => {
    setData(old => ({ ...old, player: { ...old.player, name: draftName.trim() || "Rookie", position: draftPosition, archetype: draftArchetype } }));
    setShowBuilder(false);
    showNotice("MyPLAYER saved");
  };

  const xpPercent = Math.min(100, (data.player.xp % 1000) / 10);
  const activePage = page === "Play Now" ? "Play Now" : page;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="side-top"><Brand/><button className="close-nav" onClick={() => setMobileNav(false)}><X size={19}/></button></div>
      <div className="season-tag"><span className="live-dot"/> SEASON 01 <b>YEAR ONE</b></div>
      <div className="nav-label">MAIN MENU</div>
      <nav>{navItems.map(([label, Icon]) => <button key={label} className={`nav-item ${activePage === label ? "active" : ""}`} onClick={() => {setPage(label);setMobileNav(false);}}>
        <Icon size={18}/><span>{label}</span>{label === "Season" && <i className="nav-pill">S1</i>}
      </button>)}</nav>
      <div className="nav-label extra-label">YOUR WORLD</div>
      <button className="nav-item" onClick={() => showNotice("The City is coming in a future update.")}><ShoppingBag size={18}/><span>The City</span><span className="soon">SOON</span></button>
      <button className="nav-item" onClick={() => showNotice("Online multiplayer is planned for a future update.")}><Users size={18}/><span>Online</span><span className="soon">SOON</span></button>
      <div className="sidebar-bottom">
        <div className="profile-mini"><div className="avatar">{data.player.name.slice(0,1).toUpperCase()}</div><div><b>{data.player.name}</b><span>{data.player.position} · OVR {data.player.overall}</span></div><Settings size={16}/></div>
        <div className="sidebar-foot">COURTSIDE © 2026 <span>BUILD YOUR LEGACY</span></div>
      </div>
    </aside>

    {mobileNav && <div className="scrim" onClick={() => setMobileNav(false)}/>}
    <main className="main">
      <header className="topbar">
        <button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu/></button>
        <div className="breadcrumb">COURTSIDE <span>/</span> {page.toUpperCase()}</div>
        <div className="top-actions"><div className="currency"><Coins size={16}/><b>{data.player.coins.toLocaleString()}</b><span>VC</span></div><button className="icon-btn" onClick={() => showNotice("You're all caught up.")}><Bell size={18}/></button><div className="top-avatar">{data.player.name.slice(0,1).toUpperCase()}</div></div>
      </header>

      {page === "Home" && <section className="page-content">
        <div className="hero">
          <div className="hero-copy"><div className="eyebrow"><span className="live-dot"/> THE LEAGUE IS YOURS</div><h1>MAKE YOUR<br/><em>OWN LEGACY.</em></h1><p>Build your player. Assemble your squad. Take over the league.</p>
            <div className="hero-buttons"><button className="primary-btn" onClick={() => setPage("MyCAREER")}><Play size={16} fill="currentColor"/> ENTER MYCAREER</button><button className="ghost-btn" onClick={() => setPage("Season")}>VIEW SEASON <ChevronRight size={16}/></button></div>
          </div>
          <div className="hero-player"><div className="court-lines"/><div className="hero-number">01</div><div className="hero-silhouette"><div className="hero-head"/><div className="hero-torso"/><div className="hero-arm left"/><div className="hero-arm right"/><div className="hero-leg one"/><div className="hero-leg two"/></div><div className="hero-stamp">ROOKIE<br/><b>TO LEGEND</b></div></div>
          <div className="hero-bottom"><span>01 / 04</span><div className="hero-dashes"><i/><i/><i/><i/></div><span>SEASON ONE</span></div>
        </div>

        <div className="section-heading"><div><span className="eyebrow">YOUR BASKETBALL WORLD</span><h2>JUMP BACK IN</h2></div><span className="muted">PICK UP WHERE YOU LEFT OFF</span></div>
        <div className="mode-grid">
          <button className="mode-card career" onClick={() => setPage("MyCAREER")}><div className="mode-icon"><Activity/></div><span>01 / PLAYER JOURNEY</span><h3>MYCAREER</h3><p>Make a name for yourself and climb the ranks.</p><b>CONTINUE <ChevronRight size={15}/></b></button>
          <button className="mode-card myteam" onClick={() => setPage("MyTEAM")}><div className="mode-icon"><Users/></div><span>02 / BUILD YOUR SQUAD</span><h3>MYTEAM</h3><p>Collect players and create your dream lineup.</p><b>MANAGE TEAM <ChevronRight size={15}/></b></button>
          <button className="mode-card season" onClick={() => setPage("Season")}><div className="mode-icon"><Trophy/></div><span>03 / THE RACE</span><h3>SEASON</h3><p>Chase a title through a full league season.</p><b>VIEW STANDINGS <ChevronRight size={15}/></b></button>
        </div>

        <div className="bottom-grid">
          <div className="panel next-game"><div className="panel-head"><div><span className="eyebrow">UP NEXT</span><h3>YOUR NEXT MATCHUP</h3></div><span className="tag">REGULAR SEASON</span></div><div className="matchup"><div className="team-badge lime">LV</div><div className="match-vs"><b>LVV <span>VS</span> {TEAMS[(data.seasonGame + 2) % TEAMS.length].short}</b><small>GAME {data.seasonGame} · 4 MIN QUARTERS</small></div><div className="team-badge blue">{TEAMS[(data.seasonGame + 2) % TEAMS.length].short.slice(0,2)}</div></div><button className="primary-btn full" onClick={() => playGame("season")}>PLAY NEXT GAME <Play size={15} fill="currentColor"/></button></div>
          <div className="panel record-panel"><span className="eyebrow">SEASON RECORD</span><div className="record-number">{data.wins}<span>W</span> <i>—</i> {data.losses}<span>L</span></div><div className="record-bar"><i style={{width: `${data.wins + data.losses ? data.wins/(data.wins+data.losses)*100 : 0}%`}}/></div><div className="record-foot"><span>WIN RATE</span><b>{data.wins + data.losses ? Math.round(data.wins/(data.wins+data.losses)*100) : 0}%</b></div></div>
        </div>
      </section>}

      {page === "MyCAREER" && <section className="page-content">
        <div className="page-title-row"><div><span className="eyebrow">YOUR STORY STARTS HERE</span><h1>MY<span>CAREER</span></h1><p>Create your player, earn your minutes, become a star.</p></div><button className="primary-btn" onClick={() => setShowBuilder(true)}>EDIT MYPLAYER <Plus size={16}/></button></div>
        <div className="career-overview">
          <div className="career-player-art"><div className="big-jersey">{data.player.position}</div><div className="career-player-label"><span>YOUR PLAYER</span><b>{data.player.name}</b><small>{data.player.archetype}</small></div></div>
          <div className="career-stats">
            <div className="ovr-block"><span>PLAYER OVERALL</span><strong>{data.player.overall}</strong><small>ROOKIE RATING</small></div>
            <div className="career-details"><div><span>POSITION</span><b>{data.player.position}</b></div><div><span>LEVEL</span><b>{data.player.level}</b></div><div><span>TEAM</span><b>{data.player.team}</b></div></div>
            <div className="xp-head"><span>PLAYER XP</span><b>{data.player.xp % 1000} / 1,000 XP</b></div><div className="xp-bar"><i style={{width: `${xpPercent}%`}}/></div>
            <div className="upgrade-row"><div><b>ATTRIBUTE UPGRADES</b><span>Spend VC to improve your overall rating.</span></div><button className="primary-btn" onClick={upgrade}><Zap size={15}/> UPGRADE · 300 VC</button></div>
          </div>
        </div>
        <div className="section-heading"><div><span className="eyebrow">GET BETTER EVERY GAME</span><h2>PLAYER DEVELOPMENT</h2></div></div>
        <div className="attribute-grid">{[["Finishing",72],["Shooting",75],["Playmaking",68],["Defense",64],["Rebounding",55],["Athleticism",78]].map(([n,v],i)=><div className="attribute panel" key={n}><div><span>{n}</span><b>{Math.min(99,v + data.player.overall - 68)}</b></div><div className="attribute-bar"><i style={{width:`${Math.min(99,v + data.player.overall - 68)}%`}}/></div></div>)}</div>
        <div className="panel career-cta"><div><span className="eyebrow">NEXT STEP</span><h3>PROVE YOU BELONG.</h3><p>Every game earns XP and VC. Stack good performances to level up.</p></div><button className="primary-btn" onClick={() => playGame("career")}>PLAY A GAME <Play size={15} fill="currentColor"/></button></div>
      </section>}

      {page === "MyTEAM" && <section className="page-content">
        <div className="page-title-row"><div><span className="eyebrow">COLLECT · COMPETE · CONQUER</span><h1>MY<span>TEAM</span></h1><p>Build a lineup that can compete with anybody.</p></div><div className="team-ovr"><span>LINEUP OVR</span><b>{data.myTeam.length ? Math.round(data.myTeam.reduce((a,n)=>a+(PLAYERS.find(p=>p.name===n)?.ovr||70),0)/data.myTeam.length) : "--"}</b></div></div>
        <div className="panel lineup-panel"><div className="panel-head"><div><span className="eyebrow">ACTIVE LINEUP</span><h3>STARTING FIVE <small>{data.myTeam.length}/5 PLAYERS</small></h3></div><span className="tag">CUSTOM SQUAD</span></div><div className="lineup-slots">{["PG","SG","SF","PF","C"].map((pos,i)=>{const player=PLAYERS.find(p=>p.name===data.myTeam[i]);return <div className="lineup-slot" key={pos}>{player ? <><div className="slot-card" style={{"--accent":player.color}}><b>{player.ovr}</b><span>{player.pos}</span><div className="slot-silhouette"/></div><strong>{player.name}</strong><small>{pos} · {player.archetype}</small><button onClick={()=>removePlayer(player.name)}>REMOVE</button></> : <><div className="empty-slot"><Plus/></div><strong>OPEN SLOT</strong><small>{pos}</small></>}</div>})}</div></div>
        <div className="section-heading"><div><span className="eyebrow">YOUR COLLECTION</span><h2>AVAILABLE PLAYERS</h2></div><span className="muted">{data.collection.length} CARDS OWNED</span></div>
        <div className="collection-grid">{PLAYERS.filter(p=>data.collection.includes(p.name)).map(p=><PlayerCard key={p.name} player={p} onAdd={addPlayer} owned={data.myTeam.includes(p.name)}/>)}</div>
        <div className="panel market-panel"><div><span className="eyebrow">PLAYER MARKET</span><h3>GROW YOUR COLLECTION</h3><p>More player packs and card drops are coming soon.</p></div><button className="ghost-btn" onClick={()=>showNotice("Player packs are coming soon.")}>COMING SOON <ChevronRight size={15}/></button></div>
      </section>}

      {page === "Season" && <section className="page-content">
        <div className="season-hero"><div><span className="eyebrow"><span className="live-dot"/> SEASON 01 · YEAR ONE</span><h1>THE ROAD<br/><em>TO THE TITLE.</em></h1><p>Every win matters. Make your run to the playoffs.</p></div><div className="season-trophy"><Trophy size={88}/><span>CHAMPIONSHIP<br/>CHASE</span></div></div>
        <div className="season-summary"><div className="summary-stat"><span>YOUR RECORD</span><b>{data.wins}-{data.losses}</b></div><div className="summary-stat"><span>GAMES PLAYED</span><b>{data.wins+data.losses} <small>/ 30</small></b></div><div className="summary-stat"><span>GAMES REMAINING</span><b>{Math.max(0,30-data.wins-data.losses)}</b></div><div className="summary-stat"><span>CONFERENCE RANK</span><b>— <small>UNRANKED</small></b></div></div>
        <div className="season-columns"><div className="panel standings"><div className="panel-head"><div><span className="eyebrow">LEAGUE TABLE</span><h3>POWER RANKINGS</h3></div><span className="tag">TOP 8</span></div><div className="standings-head"><span>TEAM</span><span>OVR</span><span>W-L</span></div>{TEAMS.slice().sort((a,b)=>b.rating-a.rating).map((t,i)=><div className="standing-row" key={t.short}><span className="rank">{String(i+1).padStart(2,"0")}</span><span className="team-dot" style={{background:t.color}}/><b>{t.name}</b><span>{t.rating}</span><strong>{t.record}</strong></div>)}</div>
          <div className="panel schedule"><div className="panel-head"><div><span className="eyebrow">YOUR JOURNEY</span><h3>SEASON SCHEDULE</h3></div><CalendarDays size={19}/></div>{Array.from({length:6},(_,i)=>{const opponent=TEAMS[(i+2)%TEAMS.length];const played=data.played.filter(g=>g.mode==="season")[i];return <div className="schedule-row" key={i}><div className="schedule-date"><b>{String(i+1).padStart(2,"0")}</b><span>GAME</span></div><div className="schedule-team"><span className="team-dot" style={{background:opponent.color}}/><div><b>{opponent.name}</b><small>{i%2?"AWAY":"HOME"}</small></div></div><span className={`game-status ${played ? (played.won?"win":"loss") : "upcoming"}`}>{played ? (played.won?"W":"L") : "UPCOMING"}</span></div>})}<button className="primary-btn full" onClick={()=>playGame("season")}>PLAY NEXT GAME <Play size={15} fill="currentColor"/></button></div></div>
        <div className="panel playoffs-panel"><div><span className="eyebrow">THE POSTSEASON</span><h3>PLAYOFFS ARE COMING.</h3><p>Finish in the top six to secure a playoff spot. The championship bracket unlocks after the regular season.</p></div><div className="playoff-lock"><Shield size={27}/><b>LOCKED</b></div></div>
      </section>}

      {page === "Play Now" && <section className="page-content">
        <div className="page-title-row"><div><span className="eyebrow">NO GRIND. JUST HOOPS.</span><h1>PLAY <span>NOW</span></h1><p>Pick up a quick matchup and hit the floor.</p></div></div>
        <div className="playnow-feature"><div className="playnow-copy"><span className="eyebrow">QUICK MATCH</span><h2>RUN IT<br/><em>RIGHT NOW.</em></h2><p>Jump into a fast exhibition game. Earn a little VC and XP while you're at it.</p><button className="primary-btn" onClick={()=>playGame("quick")}>START GAME <Play size={15} fill="currentColor"/></button></div><div className="playnow-court"><div className="court-circle"/><div className="court-key"/></div></div>
        <div className="section-heading"><div><span className="eyebrow">RECENT RESULTS</span><h2>GAME LOG</h2></div></div>
        <div className="panel game-log">{data.played.length ? data.played.map((g,i)=><div className="log-row" key={i}><span className={`result-dot ${g.won?"win":"loss"}`}>{g.won?"W":"L"}</span><div><b>{g.opponent}</b><small>{g.mode==="season"?"SEASON GAME":"EXHIBITION"}</small></div><strong>{g.userScore} - {g.oppScore}</strong></div>) : <div className="empty-log"><Gamepad2 size={30}/><b>NO GAMES PLAYED YET</b><span>Your results will show up here.</span></div>}</div>
      </section>}
      <footer className="main-footer"><span>COURTSIDE BASKETBALL</span><span>BUILT FOR THE LOVE OF THE GAME</span><span>V 1.0.0</span></footer>
    </main>

    {showBuilder && <div className="modal-backdrop" onClick={()=>setShowBuilder(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">CREATE YOUR IDENTITY</span><h2>EDIT MYPLAYER</h2></div><button className="icon-btn" onClick={()=>setShowBuilder(false)}><X/></button></div><label>PLAYER NAME<input value={draftName} maxLength={18} onChange={e=>setDraftName(e.target.value)} placeholder="Enter player name"/></label><label>POSITION<select value={draftPosition} onChange={e=>setDraftPosition(e.target.value)}>{["PG","SG","SF","PF","C"].map(p=><option key={p}>{p}</option>)}</select></label><label>PLAYER ARCHETYPE<select value={draftArchetype} onChange={e=>setDraftArchetype(e.target.value)}>{["Shot Creator","Sharpshooter","Two-Way Slasher","Playmaking Guard","Lockdown Defender","Paint Beast"].map(p=><option key={p}>{p}</option>)}</select></label><button className="primary-btn full" onClick={savePlayer}>SAVE PLAYER <ChevronRight size={16}/></button></div></div>}

    {gameResult && <div className="modal-backdrop" onClick={()=>setGameResult(null)}><div className="result-modal" onClick={e=>e.stopPropagation()}><div className="result-top"><span className="eyebrow">FINAL SCORE · {gameResult.mode==="season"?"REGULAR SEASON":"EXHIBITION"}</span><h2>{gameResult.won?"W":"L"}</h2><b>{gameResult.won?"THAT'S A WIN.":"BACK TO WORK."}</b></div><div className="final-score"><div><span>LVV</span><b>{gameResult.userScore}</b></div><i>—</i><div><span>{gameResult.opponent.slice(0,3).toUpperCase()}</span><b>{gameResult.oppScore}</b></div></div><div className="rewards"><div><Zap/><b>+{gameResult.xp} XP</b><span>PLAYER XP</span></div><div><Coins/><b>+{gameResult.won?180:90} VC</b><span>VIRTUAL CURRENCY</span></div></div><button className="primary-btn full" onClick={()=>setGameResult(null)}>CONTINUE <ChevronRight size={16}/></button></div></div>}
    {notice && <div className="toast"><span className="live-dot"/>{notice}</div>}
  </div>;
}

export default App;
