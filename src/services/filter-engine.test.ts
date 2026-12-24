import { describe, expect, it } from "vitest";
import { filterGames, getReviewPercent } from "./filter-engine";
import { DEFAULT_CONFIG, type GameRecord } from "../types/steam";
const neutralConfig = {...DEFAULT_CONFIG,maxPriceMinor:null,multiplayer:"any" as const};
const game = (appid:number, price:number, categories:string[], genres:string[] = ["Action"], positive=80, total=100, discount=0):GameRecord => ({
  appid, name:`Game ${appid}`, supported:true,
  price:{currency:"UAH",initial:price,final:price,discount_percent:discount,initial_formatted:"",final_formatted:""},
  metadataStatus:"verified",
  details:{steam_appid:appid,name:`Game ${appid}`,categories:categories.map((description,i)=>({id:i,description})),genres:genres.map((description,i)=>({id:String(i),description}))},
  reviews:{review_score:8,review_score_desc:"Very Positive",total_positive:positive,total_negative:total-positive,total_reviews:total}
});
describe("filterGames",()=>{
  it("uses strict less-than by default",()=>{const results=filterGames([game(1,3000,["Online Co-op"]),game(2,3100,["Online Co-op"])],DEFAULT_CONFIG);expect(results.map(x=>x.appid)).toEqual([1]);});
  it("supports less-than-or-equal",()=>{const results=filterGames([game(1,3100,["Online Co-op"])],{...DEFAULT_CONFIG,priceComparison:"lte"});expect(results).toHaveLength(1);});
  it("requires the selected Steam category metadata",()=>{const results=filterGames([game(1,1000,["Single-player"]),game(2,1000,["Online Co-op"])],DEFAULT_CONFIG);expect(results.map(x=>x.appid)).toEqual([2]);});
  it("excludes unknown prices when a maximum is active",()=>{const unknown={...game(1,100,["Online Co-op"]),price:undefined};expect(filterGames([unknown],DEFAULT_CONFIG)).toHaveLength(0);});
  it("filters by genre using Steam metadata",()=>{const results=filterGames([game(1,1000,[],["RPG"]),game(2,1000,[],["Action"])],{...neutralConfig,genre:"RPG"});expect(results.map(x=>x.appid)).toEqual([1]);});
  it("filters by minimum discount",()=>{const results=filterGames([game(1,1000,[],["RPG"],80,100,20),game(2,1000,[],["RPG"],80,100,10)],{...neutralConfig,minDiscount:15});expect(results.map(x=>x.appid)).toEqual([1]);});
  it("filters by positive review percentage and minimum review count",()=>{const results=filterGames([game(1,1000,[],["RPG"],90,100),game(2,1000,[],["RPG"],114,120)],{...neutralConfig,minReviewPercent:90,minReviewCount:105});expect(results.map(x=>x.appid)).toEqual([2]);});
  it("excludes games when review data is unavailable and a review threshold is active",()=>{const unknown={...game(1,1000,[],["RPG"]),reviews:undefined};expect(filterGames([unknown],{...neutralConfig,minReviewPercent:70})).toHaveLength(0);});
  it("combines custom rules with AND logic",()=>{const results=filterGames([game(1,1000,[],["RPG"],90,100,30),game(2,1000,[],["RPG"],90,100,10)],{...neutralConfig,customRules:[{id:"a",field:"discount",operator:"gte",value:20},{id:"b",field:"reviewPercent",operator:"gte",value:85}],customLogic:"and"});expect(results.map(x=>x.appid)).toEqual([1]);});
  it("supports OR and NOT custom logic",()=>{const list=[game(1,1000,[],["RPG"],90,100,30),game(2,1000,[],["Action"],60,100,0)];const rules=[{id:"a",field:"discount" as const,operator:"gte" as const,value:20},{id:"b",field:"genre" as const,operator:"contains" as const,value:"action"}];expect(filterGames(list,{...DEFAULT_CONFIG,customRules:rules,customLogic:"or"})).toHaveLength(2);expect(filterGames(list,{...DEFAULT_CONFIG,customRules:rules,customLogic:"not"})).toHaveLength(0);});
  it("calculates positive review percentage from Steam totals",()=>{expect(getReviewPercent(game(1,100,[],[],75,100))).toBe(75);});
});
