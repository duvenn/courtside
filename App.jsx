import React, { lazy, Suspense, useEffect, useState } from "react";

const PlayerModel = lazy(() => import("./PlayerModel.jsx"));
const TestCourt3D = lazy(() => import("./TestCourt3D.jsx"));

function PlayerModelPreview(props) {
  return (
    <Suspense fallback={<div className="player-model player-model-loading" aria-hidden="true"><span/></div>}>
      <PlayerModel {...props}/>
    </Suspense>
  );
}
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

const DEFAULT_PLAYER = { name: "ROOKIE", position: "PG", skinTone: "#805640", hairColor: "#171514", hairStyle: "short-curls", jerseyNumber: "23", jerseyColor: "#b92f32", shortsColor: "#171c22", shoeColor: "#f3f1eb", sockColor: "#f4f0e8", overall: 68, coins: 1200 };
function makeId() { return globalThis.crypto?.randomUUID?.() || "profile-" + Date.now() + "-" + Math.random().toString(36).slice(2); }
function normalizePlayer(candidate = {}) {
  const source = candidate && typeof candidate === "object" ? candidate : {};
  const merged = { ...DEFAULT_PLAYER, ...source };
  const boundedNumber = (value, fallback, min, max) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
  };
  const safeColor = (value, fallback) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  const rawName = typeof merged.name === "string" ? merged.name.trim() : "ROOKIE";
  return {
    ...merged,
    name: rawName.slice(0, 14).toUpperCase() || "ROOKIE",
    position: ["PG", "SG", "SF", "PF", "C"].includes(merged.position) ? merged.position : "PG",
    skinTone: safeColor(merged.skinTone, DEFAULT_PLAYER.skinTone),
    hairColor: safeColor(merged.hairColor, DEFAULT_PLAYER.hairColor),
    hairStyle: ["short-curls", "waves", "buzz"].includes(merged.hairStyle) ? merged.hairStyle : DEFAULT_PLAYER.hairStyle,
    jerseyNumber: String(boundedNumber(merged.jerseyNumber, 23, 0, 99)),
    jerseyColor: safeColor(merged.jerseyColor, DEFAULT_PLAYER.jerseyColor),
    shortsColor: safeColor(merged.shortsColor, DEFAULT_PLAYER.shortsColor),
    shoeColor: safeColor(merged.shoeColor, DEFAULT_PLAYER.shoeColor),
    sockColor: safeColor(merged.sockColor, DEFAULT_PLAYER.sockColor),
    overall: boundedNumber(merged.overall, 68, 1, 99),
    coins: boundedNumber(merged.coins, 1200, 0, 999999999)
  };
}
function getSavedProfiles() {
  try {
    const raw = JSON.parse(localStorage.getItem("courtside-profiles") || "null");
    if (Array.isArray(raw?.profiles) && raw.profiles.length) {
      const profiles = raw.profiles
        .filter(profile => profile && typeof profile === "object")
        .map((profile, index) => ({
          ...profile,
          id: typeof profile.id === "string" && profile.id ? profile.id : makeId(),
          label: typeof profile.label === "string" && profile.label.trim() ? profile.label.trim().slice(0, 20) : "PLAYER " + (index + 1),
          player: normalizePlayer(profile.player)
        }));
      if (profiles.length) {
        const activeId = profiles.some(profile => profile.id === raw.activeId) ? raw.activeId : profiles[0].id;
        return { profiles, activeId };
      }
    }
    const legacy = JSON.parse(localStorage.getItem("courtside-save") || "null");
    const player = normalizePlayer(legacy?.player);
    const profile = { id: makeId(), label: player.name === "ROOKIE" ? "PLAYER 1" : player.name, player };
    return { profiles: [profile], activeId: profile.id };
  } catch {
    const profile = { id: makeId(), label: "PLAYER 1", player: normalizePlayer() };
    return { profiles: [profile], activeId: profile.id };
  }
}
function detectDevice() {
  const ua = navigator.userAgent || "";
  const platform = navigator.userAgentData?.platform || navigator.platform || "";
  const isTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isMobile = !isTablet && (/Mobi|Android|iPhone|iPod/i.test(ua));
  const type = isTablet ? "TABLET" : isMobile ? "PHONE" : "DESKTOP";
  const os = /Windows/i.test(ua) ? "WINDOWS" : /Mac|iPhone|iPad/i.test(ua) ? "APPLE" : /Android/i.test(ua) ? "ANDROID" : /Linux/i.test(ua) ? "LINUX" : "UNKNOWN OS";
  const browser = /Edg\//i.test(ua) ? "EDGE" : /Firefox\//i.test(ua) ? "FIREFOX" : /CriOS|Chrome\//i.test(ua) ? "CHROME" : /Safari\//i.test(ua) ? "SAFARI" : "BROWSER";
  return { type, os, browser };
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
        {mode.art === "career" && <PlayerModelPreview compact skinTone={player.skinTone} jerseyNumber={player.jerseyNumber} hairColor={player.hairColor} hairStyle={player.hairStyle} jerseyColor={player.jerseyColor} shortsColor={player.shortsColor} shoeColor={player.shoeColor} sockColor={player.sockColor}/>}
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
  const [savedProfiles, setSavedProfiles] = useState(getSavedProfiles);
  const [player, setPlayer] = useState(() => savedProfiles.profiles.find(p => p.id === savedProfiles.activeId)?.player || { ...DEFAULT_PLAYER });
  const [profileOpen, setProfileOpen] = useState(false);
  const [device, setDevice] = useState({ type: "DETECTING", os: "", browser: "" });
  const [menuOpen, setMenuOpen] = useState(false);
  const [careerOpen, setCareerOpen] = useState(false);
  const [courtOpen, setCourtOpen] = useState(false);
  const [draftName, setDraftName] = useState(player.name === "ROOKIE" ? "" : player.name);
  const [draftPosition, setDraftPosition] = useState(player.position);
  const [draftSkinTone, setDraftSkinTone] = useState(player.skinTone || "#805640");
  const [draftHairColor, setDraftHairColor] = useState(player.hairColor || "#171514");
  const [draftHairStyle, setDraftHairStyle] = useState(player.hairStyle || "short-curls");
  const [draftJerseyNumber, setDraftJerseyNumber] = useState(String(player.jerseyNumber || "23"));
  const [draftJerseyColor, setDraftJerseyColor] = useState(player.jerseyColor || "#b92f32");
  const [draftShortsColor, setDraftShortsColor] = useState(player.shortsColor || "#171c22");
  const [draftShoeColor, setDraftShoeColor] = useState(player.shoeColor || "#f3f1eb");
  const [draftSockColor, setDraftSockColor] = useState(player.sockColor || "#f4f0e8");

  useEffect(() => { setDevice(detectDevice()); }, []);
  useEffect(() => { try { localStorage.setItem("courtside-profiles", JSON.stringify(savedProfiles)); } catch (error) { console.warn("Could not save Courtside profiles", error); } }, [savedProfiles]);

  const openCareer = () => { setDraftName(player.name === "ROOKIE" ? "" : player.name); setDraftPosition(player.position || "PG"); setDraftSkinTone(player.skinTone || "#805640"); setDraftHairColor(player.hairColor || "#171514"); setDraftHairStyle(player.hairStyle || "short-curls"); setDraftJerseyNumber(String(player.jerseyNumber || "23")); setDraftJerseyColor(player.jerseyColor || "#b92f32"); setDraftShortsColor(player.shortsColor || "#171c22"); setDraftShoeColor(player.shoeColor || "#f3f1eb"); setDraftSockColor(player.sockColor || "#f4f0e8"); setCareerOpen(true); setMenuOpen(false); };
  const savePlayer = (event) => {
    event.preventDefault();
    const next = normalizePlayer({ ...player, name: draftName.trim().toUpperCase().slice(0, 14) || "ROOKIE", position: draftPosition, skinTone: draftSkinTone, hairColor: draftHairColor, hairStyle: draftHairStyle, jerseyNumber: draftJerseyNumber, jerseyColor: draftJerseyColor, shortsColor: draftShortsColor, shoeColor: draftShoeColor, sockColor: draftSockColor });
    setPlayer(next);
    setSavedProfiles(current => ({ ...current, profiles: current.profiles.map(profile => profile.id === current.activeId ? { ...profile, label: next.name === "ROOKIE" ? profile.label : next.name, player: next } : profile) }));
    setCareerOpen(false);
  };

  const switchProfile = (profile) => { setSavedProfiles(current => ({ ...current, activeId: profile.id })); setPlayer(normalizePlayer(profile.player)); setProfileOpen(false); setCareerOpen(false); };
  const createProfile = () => {
    const profile = { id: makeId(), label: "PLAYER " + (savedProfiles.profiles.length + 1), player: { ...DEFAULT_PLAYER } };
    setSavedProfiles(current => ({ profiles: [...current.profiles, profile], activeId: profile.id }));
    setPlayer(profile.player); setDraftName(""); setDraftPosition("PG"); setDraftSkinTone("#805640"); setDraftHairColor("#171514"); setDraftHairStyle("short-curls"); setDraftJerseyNumber("23"); setDraftJerseyColor("#b92f32"); setDraftShortsColor("#171c22"); setDraftShoeColor("#f3f1eb"); setDraftSockColor("#f4f0e8"); setProfileOpen(false); setCareerOpen(true);
  };

  return courtOpen
    ? <Suspense fallback={<div className="court3d-loading"><b>COURTSIDE</b><span>LOADING PRACTICE COURT</span></div>}><TestCourt3D player={player} onExit={() => setCourtOpen(false)}/></Suspense>
    : <div className="game-shell">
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
        <div className="device-chip" title={device.os + " · " + device.browser}><span>{device.type}</span><small>{device.os} · {device.browser}</small></div>
        <div className="currency-display"><Coins size={15}/><b>{player.coins.toLocaleString()}</b><span>VC</span></div>
        <button className="profile-chip profile-switch-trigger" onClick={() => setProfileOpen(true)} aria-label="Switch player profile"><div className="profile-monogram">{player.name.slice(0, 1).toUpperCase()}</div><span>{player.name}<small>{player.position} · {player.overall} OVR</small></span><ChevronDown size={13}/></button>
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
          <button className="open-test-court" onPointerEnter={() => { import("./TestCourt3D.jsx").catch(() => {}); }} onTouchStart={() => { import("./TestCourt3D.jsx").catch(() => {}); }} onClick={() => setCourtOpen(true)}>ENTER TEST COURT <span>↗</span></button>
        </div>
        <div className="stage-art" aria-hidden="true">
          <div className="arena-light light-one"/>
          <div className="arena-light light-two"/>
          <div className="arena-rafters"/>
          <div className="arena-crowd"/>
          <div className="court-floor"><i/><i/><i/><b/></div>
          <div className="hero-player"><PlayerModelPreview skinTone={player.skinTone} jerseyNumber={player.jerseyNumber} hairColor={player.hairColor} hairStyle={player.hairStyle} jerseyColor={player.jerseyColor} shortsColor={player.shortsColor} shoeColor={player.shoeColor} sockColor={player.sockColor}/></div>
          <div className="stage-player-tag"><b>{player.jerseyNumber}</b><span>THE NEXT<br/>CLASS</span></div>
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
            <div className="slot-portrait"><PlayerModelPreview compact skinTone={player.skinTone} jerseyNumber={player.jerseyNumber} hairColor={player.hairColor} hairStyle={player.hairStyle} jerseyColor={player.jerseyColor} shortsColor={player.shortsColor} shoeColor={player.shoeColor} sockColor={player.sockColor}/><b>{player.position}</b></div>
            <div className="slot-details">
              <span className="slot-label">CURRENT PLAYER</span>
              <h3>{player.name}</h3>
              <p>{player.position} · PROSPECT</p>
              <div className="slot-rating"><b>{player.overall}</b><span>OVERALL</span></div>
            </div>
            <button className="slot-edit-button" onClick={openCareer}><UserRound size={14}/><span>EDIT PLAYER</span><b>↗</b></button>
          </div>
        </div>
        <div className="development-panel">
          <div className="dev-copy"><span className="section-eyebrow">FROM THE DEVELOPERS</span><h3>WE'RE BUILDING<br/>SOMETHING FOR THE CULTURE.</h3><p>Courtside is in early development. The doors are closed while we get the details right.</p></div>
          <div className="dev-mark"><span>CS</span><i/><i/><i/></div>
          <div className="dev-footer"><span>BUILD 01.26</span><span>STATUS: IN DEVELOPMENT</span><span><i/> ACTIVE PROJECT</span></div>
        </div>
      </section>
    </main>

    {profileOpen && <div className="career-overlay profile-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setProfileOpen(false); }}>
      <section className="career-modal profile-modal" role="dialog" aria-modal="true" aria-labelledby="profiles-title">
        <div className="career-modal-top"><span>COURTSIDE · LOCAL PROFILES</span><button type="button" onClick={() => setProfileOpen(false)} aria-label="Close profiles"><X size={19}/></button></div>
        <div className="career-modal-heading"><span className="section-eyebrow">SEPARATE PLAYER SAVES</span><h2 id="profiles-title">WHO'S<br/><em>PLAYING?</em></h2><p>Each profile keeps its own player, position, appearance and progress on this device.</p></div>
        <div className="profile-list">{savedProfiles.profiles.map((profile, index) => <button key={profile.id} className={"profile-choice " + (profile.id === savedProfiles.activeId ? "selected" : "")} onClick={() => switchProfile(profile)}><span className="profile-choice-avatar">{profile.player.name.slice(0,1)}</span><span><b>{profile.player.name === "ROOKIE" ? profile.label : profile.player.name}</b><small>{profile.player.position} · {profile.player.overall} OVR · SAVE {String(index + 1).padStart(2,"0")}</small></span><i>{profile.id === savedProfiles.activeId ? "ACTIVE" : "SELECT"}</i></button>)}</div>
        <button className="career-submit" type="button" onClick={createProfile}>ADD NEW PLAYER PROFILE <span>+</span></button>
        <div className="career-modal-foot"><span>LOCAL DEVICE SAVES</span><span>{savedProfiles.profiles.length} PROFILE{savedProfiles.profiles.length === 1 ? "" : "S"}</span></div>
      </section>
    </div>}
    {careerOpen && <div className="career-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCareerOpen(false); }}>
      <section className="career-modal" role="dialog" aria-modal="true" aria-labelledby="career-title">
        <div className="career-modal-top"><span>COURTSIDE · MYCAREER</span><button type="button" onClick={() => setCareerOpen(false)} aria-label="Close player creator"><X size={19}/></button></div>
        <div className="career-modal-heading"><span className="section-eyebrow">YOUR STORY STARTS HERE</span><h2 id="career-title">CREATE YOUR<br/><em>PLAYER.</em></h2><p>Choose your name and position. Your player profile is saved separately from other profiles on this device.</p></div>
        <form className="career-form" onSubmit={savePlayer}>
          <label className="career-field"><span>PLAYER NAME</span><input value={draftName} onChange={(event) => setDraftName(event.target.value)} placeholder="ENTER NAME" maxLength={14} autoFocus /></label>
          <div className="career-field"><span>POSITION</span><div className="position-options">{["PG","SG","SF","PF","C"].map(position => <button type="button" key={position} className={draftPosition === position ? "position-option selected" : "position-option"} onClick={() => setDraftPosition(position)}>{position}</button>)}</div></div>
          <div className="career-appearance">
            <label className="career-field"><span>JERSEY NUMBER</span><input className="number-input" inputMode="numeric" type="number" min="0" max="99" value={draftJerseyNumber} onChange={(event) => setDraftJerseyNumber(String(Math.max(0, Math.min(99, Number(event.target.value) || 0))))}/></label>
            <div className="career-field"><span>SKIN TONE</span><div className="skin-tone-options">{[{value:"#f0c8a5",label:"Light"},{value:"#c98d68",label:"Tan"},{value:"#805640",label:"Brown"},{value:"#593824",label:"Deep"}].map(tone => <button type="button" key={tone.value} aria-label={tone.label} title={tone.label} className={draftSkinTone === tone.value ? "skin-tone-option selected" : "skin-tone-option"} style={{backgroundColor:tone.value}} onClick={() => setDraftSkinTone(tone.value)}/>)}</div></div>
          </div>
          <div className="career-detail-row">
            <div className="career-field"><span>HAIRSTYLE</span><div className="hair-style-options">{[{value:"short-curls",label:"CURLS"},{value:"waves",label:"WAVES"},{value:"buzz",label:"BUZZ"}].map(style => <button type="button" key={style.value} className={draftHairStyle === style.value ? "hair-style-option selected" : "hair-style-option"} onClick={() => setDraftHairStyle(style.value)}>{style.label}</button>)}</div></div>
            <div className="career-field"><span>HAIR COLOR</span><div className="hair-color-options">{[{value:"#171514",label:"Black"},{value:"#38251e",label:"Brown"},{value:"#8a6545",label:"Light brown"},{value:"#c8a56b",label:"Blonde"},{value:"#a63b35",label:"Red"}].map(color => <button type="button" key={color.value} aria-label={color.label} title={color.label} className={draftHairColor === color.value ? "hair-color-option selected" : "hair-color-option"} style={{backgroundColor:color.value}} onClick={() => setDraftHairColor(color.value)}/>)}</div></div>
          </div>
          <div className="career-kit-options">
            <div className="career-field"><span>JERSEY COLOR</span><div className="kit-color-options">{[{value:"#b92f32",label:"COURTSIDE RED"},{value:"#2354a6",label:"ROYAL BLUE"},{value:"#202225",label:"BLACK"},{value:"#7042a0",label:"PURPLE"},{value:"#eeeeea",label:"WHITE"}].map(color => <button type="button" key={color.value} aria-label={color.label} title={color.label} className={draftJerseyColor === color.value ? "kit-color-option selected" : "kit-color-option"} style={{backgroundColor:color.value}} onClick={() => setDraftJerseyColor(color.value)}/>)}</div></div>
            <div className="career-field"><span>SHORTS</span><div className="kit-color-options">{[{value:"#171c22",label:"BLACK"},{value:"#dddddc",label:"WHITE"},{value:"#702528",label:"BURGUNDY"},{value:"#213a65",label:"NAVY"}].map(color => <button type="button" key={color.value} aria-label={color.label} title={color.label} className={draftShortsColor === color.value ? "kit-color-option selected" : "kit-color-option"} style={{backgroundColor:color.value}} onClick={() => setDraftShortsColor(color.value)}/>)}</div></div>
            <div className="career-field"><span>SHOES</span><div className="kit-color-options">{[{value:"#f3f1eb",label:"OFF WHITE"},{value:"#222326",label:"BLACK"},{value:"#c73632",label:"RED"},{value:"#2860af",label:"BLUE"},{value:"#cc8baa",label:"PINK"}].map(color => <button type="button" key={color.value} aria-label={color.label} title={color.label} className={draftShoeColor === color.value ? "kit-color-option selected" : "kit-color-option"} style={{backgroundColor:color.value}} onClick={() => setDraftShoeColor(color.value)}/>)}</div></div>
            <div className="career-field"><span>SOCKS</span><div className="kit-color-options">{[{value:"#f4f0e8",label:"WHITE"},{value:"#202225",label:"BLACK"},{value:"#c73632",label:"RED"},{value:"#2860af",label:"BLUE"}].map(color => <button type="button" key={color.value} aria-label={color.label} title={color.label} className={draftSockColor === color.value ? "kit-color-option selected" : "kit-color-option"} style={{backgroundColor:color.value}} onClick={() => setDraftSockColor(color.value)}/>)}</div></div>
          </div>
          <div className="career-preview"><div className="career-preview-player"><PlayerModelPreview compact skinTone={draftSkinTone} jerseyNumber={draftJerseyNumber} hairColor={draftHairColor} hairStyle={draftHairStyle} jerseyColor={draftJerseyColor} shortsColor={draftShortsColor} shoeColor={draftShoeColor} sockColor={draftSockColor}/></div><div><span>ROOKIE PROSPECT</span><b>{draftPosition} · 68 OVR</b><small>READY TO MAKE A NAME</small></div><strong>{draftJerseyNumber}</strong></div>
          <button className="career-submit" type="submit">CREATE PLAYER <span>↗</span></button>
        </form>
        <div className="career-modal-foot"><span>PROFILE {savedProfiles.profiles.findIndex(p => p.id === savedProfiles.activeId) + 1} · SAVED ON THIS DEVICE</span><span>CS / MYCAREER 001</span></div>
      </section>
    </div>}
    <footer className="game-footer"><Brand/><span>COURTSIDE BASKETBALL CLUB</span><span>© 2026 COURTSIDE</span><span className="asset-credit">3D ASSETS: BASKETBALL PLAYER, BASKETBALL & HOOP BY VINISH.DEV · CC BY 4.0 · MODIFIED</span></footer>
  </div>;
}

export default App;
