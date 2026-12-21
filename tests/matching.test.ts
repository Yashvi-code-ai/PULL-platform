import {describe,expect,it} from "vitest";
import {scoreMatch} from "../lib/matching";
describe("scoreMatch",()=>{
 it("rewards skills, role and location alignment",()=>{
  const result=scoreMatch({id:"p1",full_name:"Riya",role:"Designer",location:"Delhi",skills:["Figma"],interests:["Startups"],meeting_preference:"Remote"},{title:"Design a startup",person_needed:"Designer",skills:["Figma"],location_preference:"Delhi",meeting_preference:"Remote"});
  expect(result.score).toBeGreaterThan(60);expect(result.reasons).toContain("Relevant skills or offerings");expect(result.reasons).toContain("Role aligns with your intent");
 });
 it("returns a bounded score",()=>{const result=scoreMatch({id:"p2",full_name:"A",skills:["A","B","C","D"],interests:["A","B"]},{title:"T",skills:["A","B","C","D"],tags:["A","B"]});expect(result.score).toBeLessThanOrEqual(99);expect(result.score).toBeGreaterThanOrEqual(0);});
});
