export type Bucket = '0-5' | '6-10' | '11+';
export const buckets: Bucket[] = ['0-5', '6-10', '11+'];
export function runsBucket(runs: number): Bucket { return runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+'; }
export function predictionPoints(pick: Bucket, runs: number) { const distance = Math.abs(buckets.indexOf(pick) - buckets.indexOf(runsBucket(runs))); return distance === 0 ? 10 : distance === 1 ? 3 : 0; }
export function overs(legal: number) { return `${Math.floor(legal / 6)}.${legal % 6}`; }
export function runRate(runs: number, legal: number) { return legal ? (runs * 6 / legal).toFixed(2) : '0.00'; }
export function nextOver(legal: number) { return Math.ceil(legal / 6); }
export function mergeBalls<T extends {seq: number}>(old: T[], incoming: T[]) { const map = new Map(old.map(b => [b.seq,b])); for(const b of incoming) map.set(b.seq,b); return [...map.values()].sort((a,b)=>a.seq-b.seq); }
