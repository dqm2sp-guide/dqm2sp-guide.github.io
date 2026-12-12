function pointsFor(id){return pins.filter(p=>p.href?.split('/').pop()===id)}
function openPins(id){
  $("#detail").close();switchPage("map");atlasSearch.value=byId.get(id).name;atlasType.value="";atlasDone.checked=false;drawAtlas(id)
}
const atlasSearch=$("#atlas-search"),atlasType=$("#atlas-type"),atlasZone=$("#atlas-zone"),atlasDone=$("#atlas-done");
const kinds={monster:"怪物",strong:"强敌","mini-medal":"小徽章",chest:"宝箱",bag:"袋子",lifebud:"生命树之花",crate:"木箱",root:"树根",grass:"草",leaf:"树叶",ore:"矿石",bottle:"瓶子",pot:"罐子",matchmaking:"配合",barrel:"木桶",dresser:"柜子",book:"书籍",cave:"洞穴"};
for(const [key,label] of Object.entries(kinds))atlasType.append(option(label,key));
atlasType.value="monster";
let focusedMonster="",zoom=1;
const roster=el("div","","map-roster");$("#atlas-count").after(roster);
function drawAtlas(id="",chosen=""){
 focusedMonster=id;
 const term=atlasSearch.value.trim().normalize("NFKC"),prev=atlasZone.value;
 const matches=(id?pointsFor(id):pins).filter(p=>(!atlasType.value||p.type===atlasType.value)&&(!atlasDone.checked||!saved.steps["pin"+p.id])&&(id||[p.label,p.title,...p.lines].join(" ").normalize("NFKC").includes(term)));
 const counts=new Map();for(const p of matches)counts.set(p.map,(counts.get(p.map)||0)+1);
 atlasZone.replaceChildren(...zones.filter(z=>counts.has(z.id)).map(z=>option(z.name+" · "+counts.get(z.id),z.id)));
 if(counts.has(prev))atlasZone.value=prev;
 const zone=atlasZone.value,allHere=matches.filter(p=>p.map===zone),canvas=$("#atlas-canvas"),list=$("#atlas-list"),info=$("#atlas-info");
 roster.replaceChildren();
 const species=p=>byId.get(p.href?.split("/").pop());
 const groups=new Map();
 for(const p of allHere){const key=species(p)?.id||"other";if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p)}
 const filter=allHere.some(species)&&groups.size>1;
 const key=groups.has(chosen)?chosen:groups.keys().next().value;
 const local=filter?groups.get(key):allHere;
 if(filter)for(const [mid,pts] of groups){
  const m=byId.get(mid),btn=button("",()=>{const y=roster.scrollTop;drawAtlas(id,mid);roster.scrollTop=y});
  if(m)btn.append(monsterImage(m));else btn.append(el("b","◇"));
  btn.append(el("span",m?.name||"其他点位"));btn.setAttribute("aria-pressed",String(mid===key));roster.append(btn)
 }
 canvas.replaceChildren();list.replaceChildren();info.replaceChildren();
 $("#atlas-count").textContent=filter?"本图 "+groups.size+" 组 · "+(byId.get(key)?.name||"其他")+" "+local.length+" 处":matches.length?"共 "+matches.length+" 处 · 当前地图 "+local.length+" 处":"没有匹配点位，试试其他分类或关键词";
 if(!local.length)return;
 for(let y=0;y<2;y++)for(let x=0;x<2;x++){const img=el("img");img.alt="";img.src="maps/"+zone+"-"+x+"-"+y+".webp";canvas.append(img)}
 const panel=$("#atlas-panel");panel.scrollTo(0,0);
 local.forEach((p,i)=>{
  const title=p.label||p.title,description=p.lines.join(" · ");
  function select(center){
   for(const n of [canvas,list])n.querySelector(".chosen")?.classList.remove("chosen");
   dot.classList.add("chosen");row.classList.add("chosen");
   info.replaceChildren(el("strong",title),el("span",description));
   const mid=p.href?.split("/").pop();
   if(byId.has(mid))info.prepend(monsterImage(byId.get(mid)));if(byId.has(mid))info.append(button("查看图鉴",()=>openMonster(mid)));
   if(p.checkable)info.append(button(saved.steps["pin"+p.id]?"撤销收集":"标记已收集",()=>{saved.steps["pin"+p.id]=!saved.steps["pin"+p.id];save();drawAtlas(focusedMonster,key);$("#point"+p.id)?.click()}));
   if(center){panel.scrollTo(dot.offsetLeft-panel.clientWidth/2,dot.offsetTop-panel.clientHeight/2);panel.scrollIntoView({block:"center"})}
  }
  const done=saved.steps["pin"+p.id],dot=button(done?"✓":String(i+1),()=>select(false)),row=button((done?"✓ ":"")+(i+1)+" · "+title+" "+description,()=>select(true));
  if(species(p)){dot.replaceChildren(monsterImage(species(p),true));dot.classList.add("face");row.prepend(monsterImage(species(p)))}
  dot.id="point"+p.id;dot.title=title;dot.className=(species(p)?"face ":"")+"atlas-dot"+(done?" done":"");dot.style.left=p.pos[1]/2.56+"%";dot.style.top=-p.pos[0]/2.56+"%";
  canvas.append(dot);list.append(row);if(!i)select(false)
 })
}
atlasZone.onchange=()=>drawAtlas(focusedMonster);
atlasSearch.oninput=atlasDone.onchange=()=>drawAtlas();atlasType.onchange=()=>{atlasSearch.value="";drawAtlas()};
$("#atlas-reset").onclick=()=>{atlasSearch.value="";atlasType.value="monster";atlasDone.checked=false;drawAtlas()};
$("#atlas-zoom").onclick=()=>{zoom=zoom%3+1;$("#atlas-canvas").style.width=zoom*100+"%";$("#atlas-zoom").textContent=zoom+"×";$("#atlas-canvas .chosen")?.scrollIntoView({block:"center",inline:"center"})};
drawAtlas();

function fourResults(){
 const results=$("#pair-results"),chosen=chosenParents.filter(Boolean).map(m=>m.id),rows=[];
 for(const m of catalogue)for(const r of m.recipes.filter(r=>r.kind==="4")){
   const left=[...r.parents];if(!chosen.every(id=>{const i=left.indexOf(id);if(i<0)return false;left.splice(i,1);return true}))continue;
   const need={};for(const id of r.parents)need[id]=(need[id]||0)+1;
   const missing=Object.keys(need).reduce((sum,id)=>sum+Math.max(0,need[id]-(saved.stock[id]||0)),0);
   rows.push({m,r,missing,need})
 }
 results.replaceChildren();
 rows.sort((a,b)=>a.missing-b.missing);
 $("#pair-status").textContent="匹配 "+rows.length+" 条 · 牧场够用 "+rows.filter(x=>!x.missing).length+" 条（逐条计算）";
 for(const {m,r,missing,need} of rows){
  const box=el("article","","four-box");box.append(el("h3",m.name+" · "+(missing?"缺 "+missing+" 只":"素材齐全")),recipeCard(m,r,recipeParts(r)));
  for(const [id,n] of Object.entries(need)){
    const line=el("label"),qty=stockInput(id,false);qty.addEventListener("change",fourResults);
    line.append(el("span",byId.get(id).name+" ×"+n),"持有 ",qty);box.append(line)
  }
  box.append(button(saved.targets.includes(m.id)?"已收藏":"收藏目标",()=>{if(!saved.targets.includes(m.id))saved.targets.push(m.id);save();fourResults()}));results.append(box)
 }
 if(!rows.length)results.append(el("p","没有符合这组祖辈的配方，可移除一只再试。"))
}
function resistanceTool(groups){
 const box=infoBlock("抗性试算"),pick=el("select"),goal=el("select"),output=el("div");
 pick.ariaLabel="抗性类型";goal.ariaLabel="目标抗性";
 const values=new Map(groups.flatMap(([,v,names])=>names.map(n=>[n,Number(v)])));
 for(const [name,v] of values)pick.append(option(name+" "+v,name));
 for(const v of [100,75,50,25,0])goal.append(option("目标 "+v,String(v)));
 function refresh(){
  const base=values.get(pick.value),needed=Math.max(0,+goal.value-base);
  output.replaceChildren(el("p",needed?"还差 "+needed+" 点":"基础抗性已达标"));
  const seen=new Set();
  for(const group of skillGroups)for(const [cost,name,effect] of group.rows){
    const match=effect?.normalize("NFKC").match(/^自身(.+?)(?:属性)?抗性\+(\d+)/);
    if(match?.[1]!==pick.value||seen.has(group.name))continue;
    seen.add(group.name);output.append(button(group.name+" · "+cost+" 点 · +"+match[2]+" → "+(base+Number(match[2])),()=>showSkill(group,()=>openMonster(trail.at(-1)))))
  }
  if(!seen.size)output.append(el("small","未收录对应的防护技能"));
 }
 pick.onchange=goal.onchange=refresh;box.classList.add("res-calc");box.append(pick,goal,el("small","各技能单独试算，不累计同名特性或装备。"),output);refresh();return box
}
