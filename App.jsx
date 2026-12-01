import React, { useState } from "react";
import PlayerModel from "./PlayerModel.jsx";
import {
  Activity, CalendarDays, ChevronDown, Coins, Gamepad2, Lock,
  Menu, Shield, Trophy, UserRound, Users, X
} from "lucide-react";

const MODES = [
  { id: "01", name: "MyCAREER", subtitle: "CREATE YOUR PLAYER", detail: "Build a name. Build a legacy.", icon: Activity, art: "career" },
  { id: "02", name: "MyTEAM", subtitle: "BUILD YOUR FIVE", detail: "Collect talent. Make your lineup.", icon: Users, art: "team" },
  { id: "03", name: "SEASON", subtitle: "CHASE THE BANNER", detail: "Take a team all the way.", icon: Trophy, art: "season" },
  { id: "04", name: "PLAY NOW", subtitle: "STRAIGHT TO THE COURT", detail: "Pick up a game and hoop.", icon: Gamepad2, art: "play" }
];

const NAV = [
  { label: "HOME", icon: Shield },
  { label: "MyCAREER", icon: UserRound },
  { label: "MyTEAM", icon: Users },
  { label: "SEASON", icon: CalendarDays },
  { label: "PLAY NOW", icon: Gamepad2 }
];

function getSavedPlayer() {
  try {
    const saved = JSON.parse(localStorage.getItem("courtside-save") || "{}");
    return {
      name: saved.player?.name || "ROOKIE",
      position: saved.player?.position || "PG",
      skinTone: saved.player?.skinTone || "#805640",
      jerseyNumber: saved.player?.jerseyNumber || "23",
      overall: saved.player?.overall || 68,
      coins: saved.player?.coins || 1200
    };
  } catch {
    return { name: "ROOKIE", position: "PG", skinTone: "#805640", jerseyNumber: "23", overall: 68, coins: 1200 };
  }
}

function Brand() {
  return <div className="brand">
    <div className="brand-mark"><span>C</span></div>
    <div className="brand-copy"><b>COURTSIDE</b><span>BASKETBALL CLUB</span></div>
  </div>;
}

function ModeTile({ mode, onSelect, player }) {
  const Icon = mode.icon;
  return <article className={"mode-tile " + (mode.art === "career" ? "mode-tile-active" : "")} aria-disabled={mode.art !== "career"} onClick={mode.art === "career" ? onSelect : undefined} onKeyDown={mode.art === "career" ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(); } } : undefined} tabIndex={mode.art === "career" ? 0 : -1}>
    <div className={"mode-art art-" + mode.art}>
      <span className="mode-index">{mode.id}</span>
      <div className="mode-illustration">
        {mode.art === "career" && <PlayerModel compact skinTone={player.skinTone} jerseyNumber={player.jerseyNumber}/>}
        {mode.art === "team" && <><i/><i/><i/><i/><i/></>}
        {mode.art === "season" && <><Trophy size={51}/><i/></>}
        {mode.art === "play" && <><i className="art-ball"/><i className="art-court"/></>}
      </div>
      <span className="mode-lock">{mode.art === "career" ? "OPEN" : <><Lock size={13}/> LOCKED</>}</span>
    </div>
    <div className="mode-info">
      <div><span>{mode.subtitle}</span><h3>{mode.name}</h3><p>{mode.detail}</p></div>
      <div className="mode-lock-stamp">{mode.art === "career" ? <span className="mode-open-arrow">↗</span> : <Lock size={16}/>}</div>
    </div>
    <div className="mode-tile-foot"><span>{mode.art === "career" ? "START YOUR JOURNEY" : "UNAVAILABLE"}</span><span>{mode.art === "career" ? "PLAY NOW ↗" : "COMING LATER"}</span></div>
  </article>;
}

function App() {
  const [player, setPlayer] = useState(getSavedPlayer);
  const [menuOpen, setMenuOpen] = useState(false);
  const [careerOpen, setCareerOpen] = useState(false);
  const [draftName, setDraftName] = useState(player.name === "ROOKIE" ? "" : player.name);
  const [draftPosition, setDraftPosition] = useState(player.position);
  const [draftSkinTone, setDraftSkinTone] = useState(player.skinTone || "#805640");
  const [draftJerseyNumber, setDraftJerseyNumber] = useState(String(player.jerseyNumber || "23"));

  const openCareer = () => { setDraftName(player.name === "ROOKIE" ? "" : player.name); setDraftPosition(player.position || "PG"); setDraftSkinTone(player.skinTone || "#805640"); setDraftJerseyNumber(String(player.jerseyNumber || "23")); setCareerOpen(true); setMenuOpen(false); };
  const savePlayer = (event) => {
    event.preventDefault();
    const next = { ...player, name: draftName.trim().toUpperCase().slice(0, 14) || "ROOKIE", position: draftPosition, skinTone: draftSkinTone, jerseyNumber: draftJerseyNumber, overall: player.overall || 68, coins: player.coins || 1200 };
    setPlayer(next);
    try { localStorage.setItem("courtside-save", JSON.stringify({ player: next })); } catch (error) { console.warn("Could not save Courtside player", error); }
    setCareerOpen(false);
  };

  return <div className="game-shell">
    <header className="game-header">
      <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">
        {menuOpen ? <X size={20}/> : <Menu size={20}/>}
      </button>
      <Brand/>
      <nav className={"game-nav " + (menuOpen ? "nav-open" : "")}>
        {NAV.map((item, index) => {
          const Icon = item.icon;
          return <button key={item.label} className={index === 0 ? "nav-link active" : index === 1 ? "nav-link" : "nav-link locked"} disabled={index > 1} onClick={index === 1 ? openCareer : undefined}>
            <Icon size={15}/><span>{item.label}</span>{index !== 0 && <Lock size={11}/>}
          </button>;
        })}
      </nav>
      <div className="header-right">
        <div className="currency-display"><Coins size={15}/><b>{player.coins.toLocaleString()}</b><span>VC</span></div>
        <div className="profile-chip"><div className="profile-monogram">{player.name.slice(0, 1).toUpperCase()}</div><span>{player.name}<small>{player.position} · {player.overall} OVR</small></span><ChevronDown size={13}/></div>
      </div>
    </header>

    <main className="game-main">
      <section className="feature-stage">
        <div className="stage-texture"/>
        <div className="stage-topline">
          <span><i/> COURTSIDE LEAGUE</span>
          <span>THE NEXT GENERATION OF BASKETBALL</span>
        </div>
        <div className="stage-copy">
          <div className="season-kicker"><span>01</span> FIRST EDITION <i/> EARLY ACCESS</div>
          <h1>OWN<br/><em>THE</em> COURT<span>.</span></h1>
          <p>A new basketball world is taking shape. Build your player, assemble your squad, and make every possession count.</p>
          <div className="stage-status">
            <div className="status-lock"><Activity size={17}/></div>
            <div><b>MYCAREER IS READY</b><span>CREATE YOUR PLAYER AND GET STARTED</span></div>
          </div>
        </div>
        <div className="stage-art" aria-hidden="true">
          <div className="arena-light light-one"/>
          <div className="arena-light light-two"/>
          <div className="arena-rafters"/>
          <div className="arena-crowd"/>
          <div className="court-floor"><i/><i/><i/><b/></div>
          <div className="hero-player"><PlayerModel skinTone={player.skinTone} jerseyNumber={player.jerseyNumber}/></div>
          <div className="stage-player-tag"><b>23</b><span>THE NEXT<br/>CLASS</span></div>
          <div className="stage-number">01</div>
        </div>
        <div className="stage-bottomline"><span>EST. 2026</span><span>BUILT FOR THE LOVE OF THE GAME</span><span>CS / 001</span></div>
      </section>

      <section className="mode-section">
        <div className="section-head">
          <div><span className="section-eyebrow">CHOOSE YOUR EXPERIENCE</span><h2>GAME MODES <small> / 04</small></h2></div>
          <div className="locked-counter"><Lock size={13}/> 1 MODE AVAILABLE</div>
        </div>
        <div className="mode-grid">{MODES.map(mode => <ModeTile key={mode.id} mode={mode} player={player} onSelect={openCareer}/>)}</div>
      </section>

      <section className="bottom-panels">
        <div className="player-slot-panel">
          <div className="panel-topline"><span>PLAYER PROFILE</span><span>SLOT 01 <i/></span></div>
          <div className="player-slot-content">
            <div className="slot-portrait"><PlayerModel compact skinTone={player.skinTone} jerseyNumber={player.jerseyNumber}/><b>{player.position}</b></div>
            <div className="slot-details">
              <span className="slot-label">CURRENT PLAYER</span>
              <h3>{player.name}</h3>
              <p>{player.position} · PROSPECT</p>
              <div className="slot-rating"><b>{player.overall}</b><span>OVERALL</span></div>
            </div>
            <div className="slot-lock"><Lock size={17}/><span>EDITING LOCKED</span></div>
          </div>
        </div>
        <div className="development-panel">
          <div className="dev-copy"><span className="section-eyebrow">FROM THE DEVELOPERS</span><h3>WE'RE BUILDING<br/>SOMETHING FOR THE CULTURE.</h3><p>Courtside is in early development. The doors are closed while we get the details right.</p></div>
          <div className="dev-mark"><span>CS</span><i/><i/><i/></div>
          <div className="dev-footer"><span>BUILD 01.26</span><span>STATUS: IN DEVELOPMENT</span><span><i/> ACTIVE PROJECT</span></div>
        </div>
      </section>
    </main>

    {careerOpen && <div className="career-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCareerOpen(false); }}>
      <section className="career-modal" role="dialog" aria-modal="true" aria-labelledby="career-title">
        <div className="career-modal-top"><span>COURTSIDE · MYCAREER</span><button type="button" onClick={() => setCareerOpen(false)} aria-label="Close player creator"><X size={19}/></button></div>
        <div className="career-modal-heading"><span className="section-eyebrow">YOUR STORY STARTS HERE</span><h2 id="career-title">CREATE YOUR<br/><em>PLAYER.</em></h2><p>Choose your name and position. Your player profile will be saved on this device.</p></div>
        <form className="career-form" onSubmit={savePlayer}>
          <label className="career-field"><span>PLAYER NAME</span><input value={draftName} onChange={(event) => setDraftName(event.target.value)} placeholder="ENTER NAME" maxLength={14} autoFocus /></label>
          <div className="career-field"><span>POSITION</span><div className="position-options">{["PG","SG","SF","PF","C"].map(position => <button type="button" key={position} className={draftPosition === position ? "position-option selected" : "position-option"} onClick={() => setDraftPosition(position)}>{position}</button>)}</div></div>
          <div className="career-appearance">
            <label className="career-field"><span>JERSEY NUMBER</span><input className="number-input" inputMode="numeric" type="number" min="0" max="99" value={draftJerseyNumber} onChange={(event) => setDraftJerseyNumber(String(Math.max(0, Math.min(99, Number(event.target.value) || 0))))}/></label>
            <div className="career-field"><span>SKIN TONE</span><div className="skin-tone-options">{[{value:"#f0c8a5",label:"Light"},{value:"#c98d68",label:"Tan"},{value:"#805640",label:"Brown"},{value:"#593824",label:"Deep"}].map(tone => <button type="button" key={tone.value} aria-label={tone.label} title={tone.label} className={draftSkinTone === tone.value ? "skin-tone-option selected" : "skin-tone-option"} style={{backgroundColor:tone.value}} onClick={() => setDraftSkinTone(tone.value)}/>)}</div></div>
          </div>
          <div className="career-preview"><div className="career-preview-player"><PlayerModel compact skinTone={draftSkinTone} jerseyNumber={draftJerseyNumber}/></div><div><span>ROOKIE PROSPECT</span><b>{draftPosition} · 68 OVR</b><small>READY TO MAKE A NAME</small></div><strong>{draftJerseyNumber}</strong></div>
          <button className="career-submit" type="submit">CREATE PLAYER <span>↗</span></button>
        </form>
        <div className="career-modal-foot"><span>PLAYER DATA SAVES ON THIS DEVICE</span><span>CS / MYCAREER 001</span></div>
      </section>
    </div>}
    <footer className="game-footer"><Brand/><span>COURTSIDE BASKETBALL CLUB</span><span>© 2026 COURTSIDE</span><span className="asset-credit">3D BASE CHARACTER: VINISH.DEV · CC BY 4.0</span></footer>
  </div>;
}

export default App;
