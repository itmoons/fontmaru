import { useCallback, useEffect, useState } from "react";
export function useAsyncData<T>(loader:()=>Promise<T>,deps:unknown[]){ const [data,setData]=useState<T|null>(null); const [loading,setLoading]=useState(true); const [error,setError]=useState(""); const run=useCallback(async()=>{setLoading(true);setError("");try{setData(await loader())}catch(e){console.error(e);setError("데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.")}finally{setLoading(false)}},deps); useEffect(()=>{void run()},[run]); return {data,loading,error,retry:run,setData}; }

