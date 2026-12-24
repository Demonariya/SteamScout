import { useEffect, useMemo, useState } from "react";
import { majorToMinor, minorToMajor } from "../services/price-utils";
import { getPriceInsight } from "../services/price-history";
import { Download, FolderPlus, GitCompareArrows, Save, Trash2, Upload } from "lucide-react";
import type { DiscoveryConfig, GameRecord, GameCollection, SavedFilterProfile, PriceWatch, PriceHistoryRecord } from "../types/steam";
import {
  createBackup, deleteCollection, deleteProfile, loadCollections, loadProfiles, loadPriceWatches, loadPriceHistory, savePriceWatch, deletePriceWatch,
  parseBackup, restoreBackup, saveCollection, saveProfile, setCollectionGame
} from "../services/storage";

interface Props {
  favorites: GameRecord[];
  config: DiscoveryConfig;
  onApplyConfig: (config: DiscoveryConfig) => void;
  onImportFavorites: (favorites: GameRecord[]) => void;
}
const makeId = () => `ss-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function LibraryPanel({ favorites, config, onApplyConfig, onImportFavorites }: Props) {
  const [collections, setCollections] = useState<GameCollection[]>([]);
  const [profiles, setProfiles] = useState<SavedFilterProfile[]>([]);
  const [collectionName, setCollectionName] = useState("");
  const [profileName, setProfileName] = useState("");
  const [selectedCompare, setSelectedCompare] = useState<number[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [priceWatches, setPriceWatches] = useState<PriceWatch[]>([]);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryRecord[]>([]);
  const [watchTargets, setWatchTargets] = useState<Record<string, string>>({});

  useEffect(() => {
    void Promise.all([loadCollections(), loadProfiles(), loadPriceWatches(), loadPriceHistory()]).then(([c, p, w, h]) => {
      setCollections(c); setProfiles(p); setPriceWatches(w); setPriceHistory(h);
    });
  }, []);

  const compareGames = useMemo(
    () => favorites.filter(game => selectedCompare.includes(game.appid)),
    [favorites, selectedCompare]
  );

  async function createCollection() {
    const name = collectionName.trim();
    if (!name) return;
    const now = Date.now();
    const next = await saveCollection({ id: makeId(), name, description: "", appids: [], createdAt: now, updatedAt: now });
    setCollections(next); setCollectionName("");
  }

  const watchKey = (appid: number, country: string) => `${appid}-${country}`;

  async function addPriceWatch(game: GameRecord) {
    const key = watchKey(game.appid, config.country);
    const raw = watchTargets[key] ?? "";
    const target = Number(raw);
    if (!raw.trim() || !Number.isFinite(target) || target < 0) { setNotice("Enter a valid target price."); return; }
    const next = await savePriceWatch({ ...(priceWatches.find(item => item.appid === game.appid && item.country === config.country) ?? {}), appid: game.appid, name: game.name, country: config.country, currency: game.price?.currency || config.currency, targetPriceMinor: majorToMinor(target, game.price?.currency || config.currency), notifiedAt: undefined });
    setPriceWatches(next); setNotice(`Price alert saved for ${game.name}. Checks run every 6 hours while the browser is running.`);
  }

  async function createProfile() {
    const name = profileName.trim();
    if (!name) return;
    const now = Date.now();
    const next = await saveProfile({ id: makeId(), name, config: structuredClone(config), createdAt: now, updatedAt: now });
    setProfiles(next); setProfileName("");
  }

  async function exportBackup() {
    const backup = await createBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `steamscout-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click(); URL.revokeObjectURL(url);
    setNotice("Backup exported.");
  }

  async function importBackup(file?: File) {
    if (!file) return;
    setBusy(true); setNotice("");
    try {
      const parsed = parseBackup(JSON.parse(await file.text()));
      await restoreBackup(parsed);
      setCollections(parsed.collections); setProfiles(parsed.profiles); setPriceWatches(parsed.priceWatches ?? []); setPriceHistory(parsed.priceHistory ?? []);
      onImportFavorites(parsed.favorites); onApplyConfig(parsed.config);
      setNotice(`Imported ${parsed.favorites.length} favorites, ${parsed.collections.length} collections and ${parsed.profiles.length} profiles. Reload the extension to refresh favorites.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to import this backup.");
    } finally { setBusy(false); }
  }

  return <div className="library-layout">
    <div className="library-toolbar">
      <div><span className="eyebrow">PERSONAL WORKSPACE</span><h2>Your game library</h2><p>Organize saved games, compare picks and preserve your setup.</p></div>
      <div className="backup-actions">
        <button className="secondary-button" onClick={() => void exportBackup()}><Download size={15}/> Export backup</button>
        <label className="secondary-button file-import"><Upload size={15}/> {busy ? "Importing…" : "Import backup"}<input type="file" accept="application/json,.json" disabled={busy} onChange={event => { void importBackup(event.target.files?.[0]); event.currentTarget.value = ""; }}/></label>
      </div>
    </div>
    {notice && <div className="notice-banner">{notice}</div>}
    <section className="library-card price-watch-card">
      <div className="library-card-heading"><div><Save size={17}/><h3>Price Watch</h3></div><span>{priceWatches.length} tracked</span></div>
      <p className="library-empty">Track favorite games and receive a browser notification when the selected Steam region reaches your target price. Checks run every 6 hours while Chrome or Edge is running.</p>
      {favorites.length === 0 ? <p className="library-empty">Add games to Favorites first to create price alerts.</p> : <div className="watch-game-list">{favorites.map(game => { const existing = priceWatches.find(item => item.appid === game.appid && item.country === config.country); const currency = game.price?.currency || config.currency; return <div className="watch-game-row" key={game.appid}><div className="watch-game-name"><strong>{game.name}</strong><small>{game.price?.final_formatted || "Current price unavailable"}</small></div><label className="watch-target"><span>{currency} target</span><input type="number" min="0" step="0.01" value={watchTargets[watchKey(game.appid,config.country)] ?? (existing ? String(minorToMajor(existing.targetPriceMinor,currency)) : "")} onChange={event => setWatchTargets(current => ({...current,[watchKey(game.appid,config.country)]:event.target.value}))} placeholder="Target"/></label><button className="secondary-button compact-button" onClick={() => void addPriceWatch(game)} disabled={!game.price}> {existing ? "Update alert" : "Set alert"} </button>{existing && <button className="icon-button danger-button" title="Remove price alert" onClick={() => void deletePriceWatch(game.appid, config.country).then(setPriceWatches)}><Trash2 size={14}/></button>}</div>; })}</div>}
      {priceWatches.length > 0 && <div className="watch-status-list">{priceWatches.map(item => {
        const key = watchKey(item.appid,item.country);
        const current = item.lastPriceMinor;
        const reached = current !== undefined && current <= item.targetPriceMinor;
        const distance = current !== undefined && item.targetPriceMinor > 0 ? Math.max(0,((current-item.targetPriceMinor)/item.targetPriceMinor)*100) : null;
        return <article className="watch-status-row" key={key}>
          <div className="watch-status-main"><strong>{item.name}</strong><small>{item.country.toUpperCase()} · {item.currency}</small><span className={`watch-state ${current===undefined?"pending":reached?"reached":"above"}`}>{current===undefined?"Awaiting first check":reached?"Target reached":`${distance===null?"Above target":distance.toFixed(1)+"% above target"}`}</span></div>
          <div className="watch-status-metric"><small>Latest price</small><strong>{current===undefined?"Unavailable":`${minorToMajor(current,item.currency).toFixed(2)} ${item.currency}`}</strong><small>Target: {minorToMajor(item.targetPriceMinor,item.currency).toFixed(2)} {item.currency}</small></div>
          <label className="watch-target"><span>New target ({item.currency})</span><input type="number" min="0" step="0.01" value={watchTargets[key] ?? String(minorToMajor(item.targetPriceMinor,item.currency))} onChange={event=>setWatchTargets(state=>({...state,[key]:event.target.value}))}/></label>
          <button className="secondary-button compact-button" onClick={()=>{const raw=watchTargets[key]??String(minorToMajor(item.targetPriceMinor,item.currency));const value=Number(raw);if(!raw.trim()||!Number.isFinite(value)||value<0){setNotice("Enter a valid target price.");return;}void savePriceWatch({...item,targetPriceMinor:majorToMinor(value,item.currency),notifiedAt:undefined}).then(next=>{setPriceWatches(next);setNotice(`Updated price target for ${item.name}.`);});}}>Update</button>
          <button className="icon-button danger-button" title="Remove price watch" onClick={()=>void deletePriceWatch(item.appid,item.country).then(next=>{setPriceWatches(next);setNotice(`Removed price watch for ${item.name}.`);})}><Trash2 size={14}/></button>
          <small className="watch-checked">{item.lastCheckedAt? `Last checked ${new Date(item.lastCheckedAt).toLocaleString()}`:"No successful check yet"}</small>
        </article>;
      })}</div>}
    </section>
    <section className="library-card price-history-card">
      <div className="library-card-heading"><div><GitCompareArrows size={17}/><h3>Price History &amp; Deal Intelligence</h3></div><span>{priceHistory.length} games</span></div>
      <p className="library-empty">Regional snapshots are collected by Price Watch every six hours. Recorded lows are based only on the period since tracking began, not Steam's full historical price database.</p>
      {priceHistory.length === 0 ? <p className="library-empty">No price snapshots yet. Add a Price Watch and wait for its first scheduled check.</p> : <div className="price-history-list">{priceHistory.map(record => { const insight = getPriceInsight(record); if (!insight) return null; const signal = insight.signal === "record-low" ? "Lowest observed" : insight.signal === "below-average" ? "Below observed average" : insight.signal === "at-average" ? "At observed average" : insight.signal === "above-average" ? "Above observed average" : "Collecting data"; return <article className="price-history-row" key={`${record.appid}-${record.country}`}><div className="price-history-title"><strong>{record.name}</strong><small>{record.country.toUpperCase()} · {insight.samples} snapshots · Last checked {new Date(record.points[record.points.length - 1].timestamp).toLocaleString()}</small></div><div className="price-history-metrics"><div><small>Latest</small><strong>{minorToMajor(insight.latest, record.currency).toFixed(2)} {record.currency}</strong></div><div><small>Lowest observed</small><strong>{minorToMajor(insight.lowest, record.currency).toFixed(2)} {record.currency}</strong></div><div><small>Average</small><strong>{minorToMajor(insight.average, record.currency).toFixed(2)} {record.currency}</strong></div><div><small>Change since first</small><strong>{insight.changePercent > 0 ? "+" : ""}{insight.changePercent.toFixed(1)}%</strong></div></div><span className={`deal-signal ${insight.signal}`}>{signal}</span></article>; })}</div>}
    </section>
    <div className="library-columns">
      <section className="library-card">
        <div className="library-card-heading"><div><FolderPlus size={17}/><h3>Collections</h3></div><span>{collections.length}</span></div>
        <form className="inline-create" onSubmit={event => { event.preventDefault(); void createCollection(); }}>
          <input value={collectionName} onChange={event => setCollectionName(event.target.value)} placeholder="Collection name" maxLength={48}/>
          <button className="primary-button" type="submit" disabled={!collectionName.trim()}>Create</button>
        </form>
        {collections.length === 0 ? <p className="library-empty">Create collections such as Co-op, Backlog or Favorites.</p> : collections.map(collection =>
          <div className="collection-row" key={collection.id}>
            <div className="collection-title"><strong>{collection.name}</strong><small>{collection.appids.length} games</small></div>
            <button className="icon-button danger-button" title="Delete collection" onClick={() => void deleteCollection(collection.id).then(setCollections)}><Trash2 size={14}/></button>
            <div className="collection-games">
              {favorites.length === 0 ? <small>Save games first to add them here.</small> : favorites.map(game =>
                <label key={game.appid}><input type="checkbox" checked={collection.appids.includes(game.appid)} onChange={event => void setCollectionGame(collection.id, game.appid, event.target.checked).then(setCollections)}/>{game.name}</label>
              )}
            </div>
          </div>
        )}
      </section>
      <section className="library-card">
        <div className="library-card-heading"><div><Save size={17}/><h3>Saved filter profiles</h3></div><span>{profiles.length}</span></div>
        <form className="inline-create" onSubmit={event => { event.preventDefault(); void createProfile(); }}>
          <input value={profileName} onChange={event => setProfileName(event.target.value)} placeholder="Profile name" maxLength={48}/>
          <button className="primary-button" type="submit" disabled={!profileName.trim()}>Save</button>
        </form>
        {profiles.length === 0 ? <p className="library-empty">Save your current discovery filters for one-click reuse.</p> : profiles.map(profile =>
          <div className="profile-row" key={profile.id}>
            <div><strong>{profile.name}</strong><small>{profile.config.country.toUpperCase()} · {profile.config.currency} · {profile.config.multiplayer}</small></div>
            <button className="secondary-button compact-button" onClick={() => { onApplyConfig(profile.config); setNotice(`Applied profile: ${profile.name}`); }}>Apply</button>
            <button className="icon-button danger-button" title="Delete profile" onClick={() => void deleteProfile(profile.id).then(setProfiles)}><Trash2 size={14}/></button>
          </div>
        )}
      </section>
    </div>
    <section className="library-card compare-card">
      <div className="library-card-heading"><div><GitCompareArrows size={17}/><h3>Game comparison</h3></div><span>{selectedCompare.length}/4 selected</span></div>
      {favorites.length === 0 ? <p className="library-empty">Add games to Favorites to compare them side by side.</p> : <>
        <div className="compare-picker">{favorites.map(game => <label key={game.appid}><input type="checkbox" checked={selectedCompare.includes(game.appid)} disabled={!selectedCompare.includes(game.appid) && selectedCompare.length >= 4} onChange={event => setSelectedCompare(current => event.target.checked ? [...current, game.appid] : current.filter(id => id !== game.appid))}/>{game.name}</label>)}</div>
        {compareGames.length > 0 && <div className="comparison-table" style={{gridTemplateColumns:`minmax(100px,1fr) repeat(${compareGames.length},minmax(120px,1fr))`}}><div className="comparison-label">Game</div>{compareGames.map(game => <strong key={game.appid}>{game.name}</strong>)}
          <div className="comparison-label">Price</div>{compareGames.map(game => <span key={game.appid}>{game.price?.final_formatted || "Unavailable"}</span>)}
          <div className="comparison-label">Discount</div>{compareGames.map(game => <span key={game.appid}>{game.price?.discount_percent != null ? `${game.price.discount_percent}%` : "—"}</span>)}
          <div className="comparison-label">Positive reviews</div>{compareGames.map(game => <span key={game.appid}>{game.reviews?.total_reviews ? `${Math.round(game.reviews.total_positive / game.reviews.total_reviews * 100)}% · ${game.reviews.total_reviews.toLocaleString()} reviews` : "Unavailable"}</span>)}
          <div className="comparison-label">Genres</div>{compareGames.map(game => <span key={game.appid}>{game.details?.genres?.map(genre => genre.description).join(", ") || "Unavailable"}</span>)}
          <div className="comparison-label">Platforms</div>{compareGames.map(game => <span key={game.appid}>{["Windows","Mac","Linux"].filter(platform => game.platforms?.[platform.toLowerCase() as "windows"|"mac"|"linux"]).join(", ") || "Unavailable"}</span>)}
        </div>}
      </>}
    </section>
  </div>;
}
