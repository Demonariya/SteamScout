import { describe, expect, it } from "vitest";
import { filterGames } from "./filter-engine";
import { DEFAULT_CONFIG, type GameRecord } from "../types/steam";
const game = (appid:number,price:number,categories:string[]):GameRecord => ({appid,name:`Game ${appid}`,supported:true,price:{currency:"UAH",initial:price,final:price,discount_percent:0,initial_formatted:"",final_formatted:""},metadataStatus:"verified",details:{steam_appid:appid,name:`Game ${appid}`,categories:categories.map((description,i)=>({id:i,description}))}});
describe("filterGames",()=>{
  it("uses strict less-than by default",()=>{const results=filterGames([game(1,3000,["Online Co-op"]),game(2,3100,["Online Co-op"])],DEFAULT_CONFIG);expect(results.map(x=>x.appid)).toEqual([1]);});
  it("supports less-than-or-equal",()=>{const results=filterGames([game(1,3100,["Online Co-op"])],{...DEFAULT_CONFIG,priceComparison:"lte"});expect(results).toHaveLength(1);});
  it("requires the selected Steam category metadata",()=>{const results=filterGames([game(1,1000,["Single-player"]),game(2,1000,["Online Co-op"])],DEFAULT_CONFIG);expect(results.map(x=>x.appid)).toEqual([2]);});
  it("excludes unknown prices when a maximum is active",()=>{const unknown={...game(1,100,["Online Co-op"]),price:undefined};expect(filterGames([unknown],DEFAULT_CONFIG)).toHaveLength(0);});
});
