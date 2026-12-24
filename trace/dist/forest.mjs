/** Numeric Isolation Forest. Shorter paths mean higher scores. */
export function isolate(matrix,{trees=48,sampleSize=128,seed=42}={}){
  if(!Array.isArray(matrix))throw new TypeError('Expected an array of rows');
  if(!Number.isInteger(trees)||trees<1||!Number.isInteger(sampleSize)||sampleSize<2||!Number.isInteger(seed))throw new RangeError('Invalid forest options');
  const n=matrix.length;
  if(!n)return [];
  const width=matrix[0]?.length;
  for(const row of matrix)if(!Array.isArray(row)||row.length!==width)throw new TypeError('Expected equally sized numeric rows');
  const columns=[],known=new Uint8Array(n);
  for(let j=0;j<width;j++){
    const col=new Float64Array(n);
    let lo=Infinity,hi=-Infinity,count=0;
    for(let i=0;i<n;i++){
      const v=matrix[i][j];
      if(!Number.isFinite(v)){col[i]=NaN;continue}
      col[i]=v;lo=Math.min(lo,v);hi=Math.max(hi,v);count++;
    }
    if(lo===hi||!count)continue;
    columns.push(col);
    if(count===n){known.fill(1);continue}
    const sorted=col.filter(Number.isFinite).sort();
    const a=sorted[(count-1)>>1],b=sorted[count>>1],median=a===b?a:a/2+b/2;
    for(let i=0;i<n;i++){
      if(Number.isNaN(col[i]))col[i]=median;
      else known[i]=1;
    }
  }
  const ids=new Uint32Array(n);
  let usable=0;
  for(let i=0;i<n;i++)if(known[i])ids[usable++]=i;
  const scores=new Array(n).fill(.5);
  const size=Math.min(usable,sampleSize);
  if(size<=2)return scores;
  let state=(seed>>>0)||0x9e3779b9;
  function random(){state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296}
  // Expected extra length for a leaf containing k observations.
  const c=new Float64Array(size+1);
  for(let k=2;k<=size;k++)c[k]=c[k-1]+2/k;
  const maxDepth=Math.ceil(Math.log2(size)),totals=new Float64Array(n);
  const feature=new Int32Array(2*size),right=new Int32Array(2*size),value=new Float64Array(2*size);
  let nodes;
  function grow(start,end,depth){
    const node=nodes++,count=end-start;
    let selected=-1,lo,hi;
    if(count>1&&depth<maxDepth){
      let candidates=0;
      for(let j=0;j<columns.length;j++){
        const col=columns[j];
        let min=Infinity,max=-Infinity;
        for(let i=start;i<end;i++){const v=col[ids[i]];min=Math.min(min,v);max=Math.max(max,v)}
        if(min===max)continue;
        candidates++;
        if(random()*candidates<1){selected=j;lo=min;hi=max}
      }
    }
    feature[node]=selected;
    if(selected===-1){value[node]=depth+c[count];return}
    const u=random(),split=lo*(1-u)+hi*u,cut=split>=lo&&split<hi?split:lo;
    value[node]=cut;
    const col=columns[selected];
    let mid=start;
    for(let i=start;i<end;i++){
      const id=ids[i];
      if(col[id]<=cut){ids[i]=ids[mid];ids[mid++]=id}
    }
    grow(start,mid,depth+1);
    right[node]=nodes;
    grow(mid,end,depth+1);
  }
  for(let t=0;t<trees;t++){
    for(let i=0;i<size;i++){
      const j=i+Math.floor(random()*(usable-i)),id=ids[j];
      ids[j]=ids[i];ids[i]=id;
    }
    nodes=0;grow(0,size,0);
    for(let i=0;i<n;i++){
      if(!known[i])continue;
      let p=0;
      while(feature[p]>=0)p=columns[feature[p]][i]<=value[p]?p+1:right[p];
      totals[i]+=value[p];
    }
  }
  const normalizer=trees*c[size];
  for(let i=0;i<n;i++)if(known[i])scores[i]=2**(-totals[i]/normalizer);
  return scores;
}
