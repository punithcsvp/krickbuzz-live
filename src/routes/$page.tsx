import {createFileRoute,redirect,notFound} from '@tanstack/react-router';
export const Route=createFileRoute('/$page')({beforeLoad:({params})=>{if(params.page==='index')throw redirect({to:'/'});throw notFound();}});
