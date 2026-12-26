import {createFileRoute} from '@tanstack/react-router';
export const Route=createFileRoute('/api/$')({server:{handlers:{GET:async({request})=>{const {api}=await import('../../lib/match.server');return api(request);},POST:async({request})=>{const {api}=await import('../../lib/match.server');return api(request);}}}});
