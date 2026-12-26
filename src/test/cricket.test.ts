import { describe, it, expect } from 'vitest';
import { overs, runRate, predictionPoints, runsBucket, nextOver, mergeBalls } from '../lib/cricket';
describe('Cricket rules from the brief',()=>{
 it('counts overs from legal balls only',()=>{expect(overs(17)).toBe('2.5');expect(runRate(30,17)).toBe('10.59');expect(runRate(0,0)).toBe('0.00');});
 it('uses inclusive bucket boundaries',()=>{expect([5,6,10,11].map(runsBucket)).toEqual(['0-5','6-10','6-10','11+']);});
 it('awards 10 for correct prediction',()=>expect(predictionPoints('6-10',8)).toBe(10));
 it('awards 3 for adjacent prediction',()=>expect(predictionPoints('0-5',8)).toBe(3));
 it('awards zero for nonadjacent prediction',()=>expect(predictionPoints('0-5',12)).toBe(0));
 it('targets the next unstarted over',()=>{expect(nextOver(6)).toBe(1);expect(nextOver(7)).toBe(2);});
 it('replays in sequence without duplicates',()=>expect(mergeBalls([{seq:2},{seq:1}],[{seq:2},{seq:3}])).toEqual([{seq:1},{seq:2},{seq:3}]));
});
