export function CloverProgress({value}:{value:number}){const filled=Math.ceil(Math.max(0,Math.min(100,value))/25);return <div className="clover-progress" aria-label={`진행률 ${value}%`}><div>{[0,1,2,3].map(i=><i className={i<filled?"filled":""} key={i}/>)}</div><b>{value}%</b></div>}

