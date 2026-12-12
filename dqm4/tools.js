"use strict";
function choice(box,label,items){
 const field=el("label",label),s=el("select");s.ariaLabel=label;
 items.forEach((v,i)=>s.append(option(v,String(i))));field.append(s);box.append(field);return s
}
const capsData=guideDirectory.find(g=>g[2]==="stat-caps")[3], blood=capsData[3][1].slice(1), moods=capsData[2][1].slice(1);
function capTool(m,stats){
 const b=infoBlock("个体上限试算"),grid=el("div","","lab-grid"),table=el("table","","monster-stats");
 const size=choice(grid,"体型",["S","L"]),turn=choice(grid,"行动次数",["1次","1～2次","1～3次","2次","2～3次"]),mood=choice(grid,"性格",["不修正",...moods.map(r=>r[0])]);
 const max=({G:3,F:5,E:10,D:20,C:35,B:50,A:70,S:85,X:100})[m.rank],plus=el("input"),label=el("label","追加值（最高 "+max+"）");
 Object.assign(plus,{type:"number",min:"0",max:String(max),value:String(max)});label.append(plus);grid.append(label);
 const family=["亲代一","亲代二","祖辈一","祖辈二","祖辈三","祖辈四"].map(n=>choice(grid,n,["未指定",...blood.map(r=>r[0])]));
 function update(){
  const plusN=Math.min(max,Math.max(0,Math.floor(+plus.value||0))),idx=family.map(f=>+f.value),grand=idx.slice(2);
  table.replaceChildren();const h=table.insertRow();for(const t of ["能力","基础","系加成","上限"])h.append(el("th",t));
  stats.slice(0,6).forEach(([name,base],i)=>{
   const bonus=(grand.every(Boolean)&&new Set(grand).size===4?4:0)+idx.reduce((v,f,j)=>v+(blood[f-1]?.[i+1]?(j<2?4:2):0),0);
   const value=Math.floor(base*(10000+bonus*plusN)*(+size.value?(i<2?15:11):10)*[10,9,8,8,7][turn.value]/1000000)+(Number(moods[+mood.value-1]?.[i+1])||0);
   const row=table.insertRow();for(const v of [name,base,bonus*plusN/100+"%",value])row.append(el("td",String(v)))
  })
 }
 function actions(){
  const trait=detailsById[m.id]?.traits.find(([t,s])=>t.includes("次行动")&&(+size.value||!s.startsWith("L")));
  turn.value=String(Math.max(0,["1","1~2","1~3","2","2~3"].indexOf(trait?.[0].normalize("NFKC").replace("次行动","").replace("〜","~"))));update()
 }
 plus.onchange=()=>{plus.value=Math.max(0,Math.min(max,Math.floor(+plus.value)));update()};
 grid.oninput=update;size.onchange=actions;actions();
 b.append(grid,table,el("small","空位不计加成。行动次数可按实际特性调整，结果不含技能、饰品。"));return b
}
function trainingTree(group,back){
 const b=infoBlock("技能养成路线"),prior=g=>skillGroups.filter(x=>x.next.includes(g.name)),next=g=>g.next.map(n=>skillByName.get(n)).filter(Boolean);
 function branch(g,fn,path){
  const li=el("li"),go=button(g.name,()=>showSkill(g,()=>showSkill(group,back)));
  li.append(go);if(g.how)li.append(el("small",g.how));
  const nodes=fn(g).filter(x=>!path.has(x));if(nodes.length){const ul=el("ul");for(const x of nodes)ul.append(branch(x,fn,new Set([...path,x])));li.append(ul)}return li
 }
 for(const [title,fn] of [["往前查 · 所需技能",prior],["往后查 · 可进化技能",next]]){
  const nodes=fn(group);if(!nodes.length)continue;
  const list=el("ul","","skill-tree");b.append(el("strong",title),el("div",group.name,"tree-root"),list);
  for(const g of nodes)list.append(branch(g,fn,new Set([group,g])))
 }
 return b.querySelector("ul")?b:null
}
function buildTool(m,stats){
 const b=infoBlock("按定位配招 · 试配建议"),grid=el("div","","lab-grid"),out=el("div","","build-lines");
 const role=choice(grid,"培养方向",["物理输出","咒文输出","治疗","承伤","抢速辅助"]);
 role.value=String([2,5,3,4].map(i=>stats[i][2]/stats[i][3]).reduce((best,v,i,arr)=>v<arr[best]?i:best,0));
 if(role.value==="2")role.value="3";else if(role.value==="3")role.value="4";
 function draw(){
 const [nature,ability,skills,tips]=[
 ["勇敢",2,["攻击力提升４","敏捷提升４"],"优先学物理招式，再补攻击。抢不到先手时再投敏捷。"],
 ["冷静",5,["智力提升４","全体恢复"],"先补主攻属性，再堆智力。副治疗可换成第二种属性。"],
 ["冷静",5,["全体恢复","超恢复ＳＰ"],"先学群体回复，再补复活与续航。优先防沉睡和麻痹。"],
 ["勤奋努力",0,["防御力提升４","ＨＰ恢复"],"先补生存，再选自我恢复。对咒文队优先补对应属性抗性。"],
 ["横冲直撞",4,["敏捷提升４","全体恢复"],"优先敏捷，再补群体恢复。行动顺序还会受特性影响。"]
 ][role.value];
 const element=detailsById[m.id]?.traits.find(([n])=>skillByName.has(n.replace(/秘诀$/,"之精髓"))&&n.endsWith("秘诀"));
 if(+role.value===1)skills[1]=element?element[0].replace("秘诀","之精髓"):"火之精髓";
 const talent=detailsById[m.id]?.talent;
 out.replaceChildren(el("p",nature+" · "+stats[ability][0]+" 基础上限 "+stats[ability][1]),el("p",tips));
 for(const name of new Set([talent,...skills])){
  const g=skillByName.get(name);if(!g)continue;
  out.append(button((talent===name?"原生 · ":"候选 · ")+name,()=>showSkill(g,()=>openMonster(m.id))),el("small",g.rows.slice(-3).map(r=>r[1]).join(" / ")))
 }
 }
 role.onchange=draw;draw();b.append(grid,out);return b
}
function reverseLookup(){
 const b=el("details","","tool-panel"),summary=el("summary","组合反查 · 特性与原生技能"),q=el("input"),out=el("div","","lookup"),filter=el("div","","lab-grid");
 q.type="search";q.placeholder="多个条件用空格分开，如 电击 美拉";q.ariaLabel="组合反查";
 const size=choice(filter,"体型",["S","L"]),family=choice(filter,"系别",["全部",...new Set(catalogue.map(m=>m.family))]);
 function search(){
 const terms=normalizeSkill(q.value.trim()).split(/\s+/).filter(Boolean);
 out.replaceChildren();if(!terms.length)return;
 for(const m of catalogue){
  if(+family.value&&m.family!==family.selectedOptions[0].textContent)continue;
  const d=detailsById[m.id];if(!d)continue;
  const fields=[...d.traits.filter(t=>+size.value||!t[1].startsWith("L")).map(t=>t[0]),d.talent,...(skillByName.get(d.talent)?.rows||d.abilities).map(r=>r[1])].filter(Boolean);
  if(!terms.every(t=>fields.some(f=>normalizeSkill(f).includes(t))))continue;
  const row=monsterButton(m.id);row.append(el("small",fields.filter(f=>terms.some(t=>normalizeSkill(f).includes(t))).join(" · ")));out.append(row)
 }
 out.prepend(el("p","符合全部条件 "+out.children.length+" 种"))
 }
 q.oninput=filter.onchange=search;b.append(summary,q,filter,out);$("#skills .catalog-heading").after(b)
}
reverseLookup();
function routeSteps(){
 const routes=[
 ["开局与祠堂",["枯木城","荒地洞窟","沉默祠堂"],["先推进城堡事件拿浇水壶，出城学会鲁拉后再沿路激活树根。","荒地洞窟深处击败柯加拉萨。回镇整队，往东北的祠堂走。"]],
 ["沉船开箱顺序",["盛夏海岸","涡流海底","沉船"],["找红衣女子，再由海岸西南潜入海底。往北进沉船，下层北面拿红门钥匙。","开红门上楼，到西面找六个箱子。地图上北下南，依钟点开箱。","9 点 → 1 点 → 11 点 → 5 点 → 7 点 → 3 点。开错要打食人箱，再重新开。","带铁门钥匙回下层，开门打海盗巴洛。回王座之间再打 F、E 组。"]],
 ["机关大宅密道",["机关大宅"],["大木地区往西南进大宅。推开有污迹的墙，穿过暗道，走横梁开机关。","从庭园水井下地下室，竹林沿土路走。西南房间按真开关，再去入口打暗黑武将胜成。"]],
 ["灾祸之塔上楼",["灾祸之塔"],["调查雪原中央的雪球，再向北入塔。1 楼走西梯，2 楼找北梯，3 楼从南口出去。","上顶前补足 MP。癸加忒斯之后紧接佐尔博德，留好回复手段。"]],
 ["宫殿与神殿",["菠萝宫殿","丰收神殿"],["西侧宫殿先清门前敌人。下层贴西侧向南走，爬南梯，在上层绕到最西端打布西精。","回王座之间看剧情，再去大树地区南端的神殿。推动铁栅转向，在地下用浇水壶清掉紫色西瓜。","2 楼站在台座上转视角拼图。调查封印后挑战古尔格玛。"]],
 ["愁叹魔巢逐层路线",["愁叹魔巢"],["圣鸟之园事件后回王座之间找欧蜜拉。1 楼琉洛，沿路上 4 楼打穆齐斯。","5、6 楼转墙开路，7 楼托诺伊特。8 楼转栅栏，9 楼格路希。","10 至 12 楼沿路走，13 楼楼陀罗。14 楼逐个操作机关，15 楼先除两朵紫花。","塔顶两连战。第一形态结束前给队伍补血，留足第二形态的回复资源。"]],
 ["隐藏 Boss · 随机掉落",["愁叹魔巢"],["1 层 · 贾米｜超恢复、冲击防护","4 层 · 贡兹｜剑豪、气浪防护","7 层 · 盖玛｜黑暗爆炎、浮冰防护","9 层 · 伊布尔｜神圣暴雪、黑白防护","13 层 · 米尔德拉斯｜大吐息、熔岩防护","塔顶 · 艾斯塔克｜伟大咒文、闪电防护"]]
 ];
 document.querySelectorAll("#story-steps .story-list").forEach((list,i)=>{
 const [name,maps,steps]=routes[i],box=el("details","","tool-panel"),title=el("summary"),links=el("div","","lab-grid");box.append(title);
 const update=()=>title.textContent=name+" · "+steps.filter((_,j)=>saved.steps["route-"+i+"-"+j]).length+"/"+steps.length;
 steps.forEach((t,j)=>{
 const key="route-"+i+"-"+j,check=el("input"),row=el("label","","route-check");check.type="checkbox";check.checked=!!saved.steps[key];check.onchange=()=>{saved.steps[key]=check.checked;save();update()};row.append(check,t);box.append(row)
 });
 for(const z of zones.filter(z=>maps.some(n=>z.name.startsWith(n))&&pins.some(p=>p.map===z.id)))links.append(button(z.name,()=>{switchPage("map");$("#atlas-reset").click();atlasType.value="";drawAtlas();atlasZone.value=z.id;drawAtlas()}));
 update();box.append(links);list.after(box)
 })
}
routeSteps()
function resistPlan(groups){
 const box=infoBlock("多技能与饰品试算"),grid=el("div","","lab-grid"),out=el("div");
 const guards=skillGroups.filter(g=>g.rows.some(r=>r[2]?.includes("抗性+")));
 const picks=[1,2,3].map(i=>choice(grid,"技能组 "+i,["未选",...guards.map(g=>g.name)]));
 const base=groups.flatMap(([,v,names])=>names.map(n=>[n,+v])),item=choice(grid,"饰品防护·小",["未选",...base.map(r=>r[0])]);
 function render(){
 const gained=new Set(),rows=[];
 for(const x of picks)for(const [cost,name,effect] of guards[+x.value-1]?.rows||[]){
  const match=effect?.normalize("NFKC").match(/^自身(.+?)(?:属性)?抗性\+25/);
  if(match&&!gained.has(match[1])){gained.add(match[1]);rows.push(name+" · "+cost+" 点")}
 }
 out.replaceChildren(el("small","按已学会防护计算，同一种大防护只计一次。"));
 for(const [n,v] of base){
 const add=(gained.has(n)?25:0)+(item.selectedOptions[0].textContent===n?10:0);
 if(add)out.append(el("p",n+"　"+v+" + "+add+" → "+(v+add)))
 }
 for(const t of rows)out.append(el("small",t))
 }
 grid.onchange=render;render();box.append(grid,out);return box
}

