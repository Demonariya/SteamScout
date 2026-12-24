import { useEffect, useState } from "react";
import { Gamepad2, Search, ExternalLink, Heart } from "lucide-react";
import { loadConfig, loadFavorites } from "../services/storage";
import type { DiscoveryConfig, GameRecord } from "../types/steam";
export function Popup() {
 const [config,setConfig]=useState<DiscoveryConfig|null>(null); const [favorites,setFavorites]=useState<GameRecord[]>([]);
 useEffect(()=>{void Promise.all([loadConfig(),loadFavorites()]).then(([c,f])=>{setConfig(c);setFavorites(f);});},[]);
 return <div className="popup-shell"><div className="popup-brand"><div className="brand-mark"><Gamepad2 size={18}/></div><strong>Steam<span className="brand-accent">Scout</span></strong><span className="popup-version">0.1.0</span></div><div className="popup-summary"><span>ACTIVE REGION</span><strong>{config?.country.toUpperCase()??"—"} · {config?.currency??"—"}</strong><small>{config?.maxPriceMinor==null?"No price limit":`Budget ${config.currency} ${(config.maxPriceMinor/100).toFixed(2)}`}</small></div><div className="popup-stat"><Heart size={16}/><span>Saved favorites</span><strong>{favorites.length}</strong></div><button className="primary-button popup-open" onClick={()=>{const url=chrome.runtime.getURL("index.html");void chrome.tabs.create({url});}}><Search size={16}/> Open SteamScout dashboard <ExternalLink size={14}/></button><p className="popup-note">Live data is retrieved directly from Steam Store.</p></div>;
}
