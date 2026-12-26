import {createServerFn} from '@tanstack/react-start';
export const getMatch = createServerFn({method:'GET'}).handler(async()=>{const {readMatch}=await import('./match.server');return readMatch();});
