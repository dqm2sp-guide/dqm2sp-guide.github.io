"use strict";
const norm=s=>s.normalize("NFKC").toLowerCase().replace(/\s+/g,""), book=new Map(catalogue.flatMap(m=>[[norm(m.name),m],[String(+m.no),m]]));
function resolveName(s){return book.get(/^#?\d+$/.test(norm(s))?String(+norm(s).replace("#","")):norm(s))}
function parseStock(text){
 const items={},bad=[];
 for(const s of text.normalize("NFKC").replace(/\s*([×*])\s*/g,"$1").split(/[\s,、;|]+/).filter(Boolean)){
 const [,name,num]=s.match(/^(.+?)(?:[xX*×](\d+))?$/)||[],m=name&&resolveName(name),n=+(num||1);
 if(!m||n<1||n>999){bad.push(s);continue}items[m.id]=(items[m.id]||0)+n
 }return {items,bad}
}
const farm=el("div","","farm");$("#plan").prepend(farm);
farm.innerHTML=`<h2>我的牧场</h2><div class="farm-tabs"></div><div id="farm-view"></div>`;
const view=$("#farm-view"),tabs=$(".farm-tabs");
let mode=0;
function farmPage(i=mode){
 mode=i;[...tabs.children].forEach((t,j)=>t.setAttribute("aria-pressed",i===j));view.replaceChildren();[importPanel,nowPanel,progressPanel,rankPanel,teamPanel,backupPanel][i]()
}
["批量录入","能配什么","收集进度","排行对比","配队与 SP","备份"].forEach((n,i)=>tabs.append(button(n,()=>farmPage(i))));
function historyStock(){
 saved.seen||={};for(const [id,n] of Object.entries(saved.stock))if(n>0)saved.seen[id]=true
}
function refreshFarm(){save();renderPlan()}
function snapshot(){return JSON.parse(JSON.stringify(saved))}
let undoFarm;function syncChecks(){document.querySelectorAll("[data-step]").forEach(n=>n.checked=!!saved.steps[n.dataset.step]);document.querySelectorAll("#story-steps .tool-panel").forEach((box,i)=>{const checks=[...box.querySelectorAll("input")];checks.forEach((n,j)=>n.checked=!!saved.steps["route-"+i+"-"+j]);const h=box.querySelector("summary");h.textContent=h.textContent.split(" · ").slice(0,-1).join(" · ")+" · "+checks.filter(n=>n.checked).length+"/"+checks.length});document.querySelectorAll("[data-record]").forEach(n=>n.checked=!!saved.steps[n.dataset.record]);drawAtlas(focusedMonster)}
function importPanel(){
 view.innerHTML=`<textarea rows="3" placeholder="粘贴名称或编号，用空格、逗号或换行分开。例：史莱姆×3 002 003"></textarea><div class="farm-actions"></div><div id="photos"></div><div id="preview"></div>`;
 const field=view.querySelector("textarea"),actions=$(".farm-actions"),preview=$("#preview");
 function review(){
 const {items,bad}=parseStock(field.value);preview.replaceChildren();
 if(bad.length)preview.append(el("p","未匹配 · "+bad.join("、")));
 if(!Object.keys(items).length){preview.append(el("p","没有可导入的怪物"));return}
 const method=el("select");method.append(option("更新列出怪物的数量","update"),option("追加到现有数量","add"));
 const result=el("p"),list=el("div","","farm-scroll");
 function count(){result.textContent=Object.values(items).filter(Boolean).length+" 种 · "+Object.values(items).reduce((a,b)=>a+b,0)+" 只"}
 for(const id of Object.keys(items)){
 const row=el("div","","farm-row"),n=el("input");Object.assign(n,{type:"number",min:0,max:999,value:items[id]});n.oninput=()=>{items[id]=Math.min(999,Math.max(0,Math.trunc(+n.value)));count()};row.append(monsterButton(id),n);list.append(row)
 }
 count();preview.append(result,method,list,button("确认入库",()=>{undoFarm=snapshot();historyStock();for(const [id,n] of Object.entries(items))if(n)saved.stock[id]=Math.min(999,n+(method.value==="add"?saved.stock[id]||0:0));historyStock();farmPage(1);refreshFarm()}))
 }
 field.oninput=()=>preview.replaceChildren();
 actions.append(button("预览清单",review),button("多张截图 · 测试版",()=>photoImport(field,review)),button("导入备份",()=>farmPage(5)));
 if(undoFarm)actions.append(button("撤销上次导入",()=>{if(confirm("恢复导入前的手册数据？导入后的修改也会撤销。")){saved=undoFarm;undoFarm=null;syncChecks();refreshFarm();farmPage(0)}}))
}
let templates;
function thumb(ctx,x,y,w,h){
 const c=document.createElement("canvas");c.width=c.height=12;
 const t=c.getContext("2d");t.drawImage(ctx,x+w*.12,y+h*.12,w*.76,h*.76,0,0,12,12);return t.getImageData(0,0,12,12).data
}
async function loadTemplates(){
 const entries=[];
 for(let i=0;i<catalogue.length;i+=16)await Promise.all(catalogue.slice(i,i+16).map(async m=>{const img=monsterImage(m,true);await img.decode();entries.push([m,thumb(img,0,0,img.width,img.height)])}));return entries
}
function identify(data,refs){
 let first=Infinity,second=Infinity,best;
 for(const [m,p] of refs){
 let d=0;for(let i=0;i<p.length;i+=4){d+=Math.abs(data[i]-p[i])+Math.abs(data[i+1]-p[i+1])+Math.abs(data[i+2]-p[i+2]);if(d>second)break}
 if(d<first){second=first;first=d;best=m}else if(d<second)second=d
 }return {best,ok:first/432<32&&first<second*.83}
}
function photoImport(field,review){
 const box=$("#photos");box.innerHTML=`<p>选择同布局截图。依次点第一格头像左上角、末格头像右下角。只框头像阵列，不含队伍。图片只在本机处理。</p><input type="file" accept="image/*" multiple><canvas hidden></canvas><div class="lab-grid"><label>每页行数<input type="number" min="1" max="20" value="3"></label><label>每行列数<input type="number" min="1" max="20" value="5"></label></div><p class="photo-state"></p>`;
 const [files,rows,cols]=box.querySelectorAll("input"),canvas=box.querySelector("canvas"),status=$(".photo-state"),ctx=canvas.getContext("2d");let pts=[],first;
 function draw(){
 ctx.drawImage(first,0,0,canvas.width,canvas.height);ctx.strokeStyle="#00ffad";ctx.lineWidth=3;
 if(pts.length===1)ctx.strokeRect(...pts[0],8,8);
 if(pts.length===2)for(const cell of cells())ctx.strokeRect(...cell.map((v,i)=>v*(i%2?canvas.height:canvas.width)))
 }
 function cells(){
 const [[x,y],[u,v]]=pts,w=(u-x)/+cols.value,h=(v-y)/+rows.value;
 return Array.from({length:rows.value*cols.value},(_,i)=>[(x+i%cols.value*w)/canvas.width,(y+Math.floor(i/cols.value)*h)/canvas.height,w/canvas.width,h/canvas.height])
 }
 files.onchange=async()=>{if(!files.files.length)return;pts=[];try{first=await createImageBitmap(files.files[0]);canvas.width=720;canvas.height=Math.round(720*first.height/first.width);canvas.hidden=false;draw()}catch{status.textContent="无法读取，请使用 PNG 或 JPG"}};
 canvas.onclick=e=>{if(pts.length===2)pts=[];pts.push([e.offsetX*canvas.width/canvas.clientWidth,e.offsetY*canvas.height/canvas.clientHeight]);draw()};
 rows.onchange=cols.onchange=()=>{if(first&&rows.checkValidity()&&cols.checkValidity())draw()};
 const results=el("div","","farm-scroll"),start=button("识别全部截图",async()=>{
 if(pts.length!==2||pts[1].some((v,i)=>v<=pts[0][i])||![rows,cols].every(n=>n.checkValidity()&&+n.value>=1)){status.textContent="请设置行列并点选左上、右下两个角";return}
 start.disabled=true;results.replaceChildren();let uncertain=0;
 try{
 status.textContent="正在加载头像…";templates||=await loadTemplates();
 const grid=cells(),used=new Set();
 for(const f of files.files){
 const k=[f.name,f.size,f.lastModified].join();if(used.has(k))continue;used.add(k);
 const img=await createImageBitmap(f);status.textContent="已读取 "+used.size+" 页";
 for(const [x,y,w,h] of grid){
 const crop=[x*img.width,y*img.height,w*img.width,h*img.height],{best,ok}=identify(thumb(img,...crop),templates);
 const c=document.createElement("canvas");c.width=c.height=46;c.getContext("2d").drawImage(img,...crop,0,0,46,46);
 const line=el("div","","farm-row"),input=el("input");input.value=ok?best.name:"";input.placeholder="待核对或留空";input.setAttribute("list","monster-options");if(!ok)uncertain++;
 line.append(c,input);results.append(line)
 }img.close()
 }
 status.textContent="共 "+results.children.length+" 格，待核对 "+uncertain+" 格。空白跳过，请检查重复页。";apply.hidden=false
 }catch(e){status.textContent="无法识别，请使用网站版和 PNG/JPG 图片"}finally{start.disabled=false}
 }),apply=button("合并到清单",()=>{field.value+="\n"+[...results.querySelectorAll("input")].map(n=>n.value).join("\n");box.replaceChildren();review()});apply.hidden=true;box.append(start,results,apply)
}
const dataList=el("datalist");dataList.id="monster-options";dataList.append(...catalogue.map(m=>option(m.name)));document.body.append(dataList);
function stockMatches(){
 const owned=catalogue.filter(m=>saved.stock[m.id]>0),pool=new Map();
 for(const m of owned)for(const key of [m.id,m.family]){if(!pool.has(key))pool.set(key,[]);pool.get(key).push(m)}
 const out=[];
 for(const m of catalogue)for(const r of m.recipes){
 const parts=recipeParts(r);let ids;
 if(r.kind==="4"){const copy={...saved.stock};if(r.parents.every(id=>--copy[id]>=0))ids=r.parents}
 else for(const a of pool.get(parts.terms[0])||[]){
 const b=(pool.get(parts.terms[1])||[]).find(b=>(a!==b||saved.stock[a.id]>=2)&&pairReason(r,a,b));if(b){ids=[a.id,b.id];break}
 }
 if(ids){out.push({m,r,ids});break}
 }return out
}
function nowPanel(){
 const matches=stockMatches(),q=el("input"),out=el("div","","farm-scroll");q.placeholder="筛选怪物、阶级或系别";
 function draw(){
 out.replaceChildren();for(const {m,r,ids} of matches.filter(x=>norm(x.m.name+" "+x.m.family+" "+x.m.rank).includes(norm(q.value)))){
 const row=el("div","","farm-match");row.append(monsterButton(m.id),el("p",ids.map(i=>byId.get(i).name).join(" × ")+ (r.kind==="4"?" · 需两代":"")+(r.condition||"")));out.append(row)
 }
 }
 q.oninput=draw;view.append(el("h3","牧场素材匹配 "+matches.length+" 种"),el("small","每条独立试算，按现有数量匹配。另需满足等级、追加值条件。"),q,out);draw()
}
function progressPanel(){
 historyStock();const filter=el("select"),out=el("div","","farm-scroll");filter.append(option("全部系别",""),...[...new Set(catalogue.map(m=>m.family))].map(f=>option(f)));
 function draw(){const list=catalogue.filter(m=>!filter.value||filter.value===m.family),miss=list.filter(m=>!saved.seen[m.id]);out.replaceChildren(el("h3","已记录 "+(list.length-miss.length)+" / "+list.length+" · "+Math.round(100*(1-miss.length/list.length))+"%"),el("small","未记录 · 点头像查看入手方式"));
 for(const m of miss){const line=el("div","","farm-row");line.append(monsterButton(m.id),button("曾拥有",()=>{saved.seen[m.id]=true;save();draw()}));out.append(line)}}
 filter.onchange=draw;view.append(filter,out);draw()
}
function backupPanel(){
 const file=el("input"),msg=el("p");file.type="file";file.accept=".json";
 view.append(button("下载手册备份",()=>{historyStock();const a=el("a");a.href=URL.createObjectURL(new Blob([JSON.stringify({format:"dqm4-v1",saved})],{type:"application/json"}));a.download="DQM4-"+Date.now()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}),el("p","从 JSON 恢复牧场、收藏、配队与进度"),file,msg);
 file.onchange=async()=>{try{
 const {format,saved:d}=JSON.parse(await file.files[0].text());
 if(d.sp&&(!Number.isFinite(d.sp.budget)||!Array.isArray(d.sp.picks)||d.sp.picks.length!==3||!d.sp.picks.every(x=>Array.isArray(x)&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<=skillGroups.length&&Number.isFinite(x[1]))))throw Error();if(format!=="dqm4-v1"||!Array.isArray(d.targets)||!d.targets.every(id=>byId.has(id))||!Object.entries(d.stock).every(([id,n])=>byId.has(id)&&Number.isInteger(n)&&n>=0&&n<=999)||!d.steps||![d.steps,d.seen||{}].every(x=>x.constructor===Object&&Object.values(x).every(v=>typeof v==="boolean"))||!Array.isArray(d.team||[])||!(d.team||[]).every(id=>byId.has(id)))throw Error();
 msg.replaceChildren(button("恢复 "+Object.keys(d.stock).filter(k=>d.stock[k]).length+" 种库存及 "+d.targets.length+" 个目标",()=>{if(!confirm("替换当前手册记录？可在批量录入撤销。"))return;undoFarm=snapshot();saved={stock:d.stock,steps:d.steps,targets:d.targets,seen:d.seen||{},team:d.team||[],sp:d.sp||null};syncChecks();farmPage(0);refreshFarm()}))
 }catch{msg.textContent="文件格式不符，未更改数据"}}
}
let compareIds=[];
function rankPanel(){
 const grid=el("div","","lab-grid"),out=el("div","","farm-scroll"),panel=el("div"),q=el("input");q.placeholder="按名称或编号筛选";
 const metric=choice(grid,"基础上限",["HP","MP","攻击力","防御力","敏捷","智力","合计"]),family=choice(grid,"系别",["全部",...new Set(catalogue.map(m=>m.family))]),rank=choice(grid,"阶级",["全部",..."XSABCDEFG"]);
 function draw(){
 const i=+metric.value,stats=m=>monsterProfiles[m.id]?.stats?.[i]?.[1];
 const list=catalogue.filter(m=>stats(m)!=null&&(!+family.value||m.family===family.selectedOptions[0].text)&&(!+rank.value||m.rank===rank.selectedOptions[0].text)).sort((a,b)=>stats(b)-stats(a));
 out.replaceChildren();panel.replaceChildren();
 if(compareIds.length){
 const table=el("table","","monster-stats"),h=table.insertRow();h.append(el("th","对比"));
 for(const id of compareIds){const cell=el("th");cell.append(button(byId.get(id).name+" ×",()=>{compareIds=compareIds.filter(x=>x!==id);draw()}));h.append(cell)}
 for(let j=0;j<7;j++){const r=table.insertRow(),nums=compareIds.map(id=>monsterProfiles[id].stats[j][1]);r.append(el("td",monsterProfiles[compareIds[0]].stats[j][0]));for(const n of nums)r.append(el("td",String(n),n===Math.max(...nums)?"winner":""))}panel.append(table)
 }
 list.forEach((m,j)=>{if(!norm(m.name+m.no).includes(norm(q.value)))return;const row=el("div","","farm-row"),btn=button(compareIds.includes(m.id)?"移除":"对比",()=>{const y=out.scrollTop;compareIds=compareIds.includes(m.id)?compareIds.filter(x=>x!==m.id):[...compareIds,m.id];draw();out.scrollTop=y});btn.disabled=compareIds.length>=4&&!compareIds.includes(m.id);row.append(el("small",String(j+1)),monsterButton(m.id),el("strong",String(stats(m))),btn);out.append(row)})
 }
 grid.onchange=q.oninput=draw;view.append(grid,q,panel,el("small","按已收录的基础数值排序，最多比较四只。"),out);draw()
}
function teamPanel(){
 saved.team||=[];const q=el("input"),picks=el("div","","lookup"),team=el("div"),analysis=el("p"),sp=el("div");
 q.placeholder="输入名称或编号添加队员";q.oninput=()=>{picks.replaceChildren();if(!q.value)return;for(const m of catalogue.filter(m=>norm(m.name+m.no).includes(norm(q.value))).slice(0,10)){
 const b=button(m.name,()=>{if(saved.team.length>=4)return;saved.team.push(m.id);q.value="";picks.replaceChildren();save();draw()});b.prepend(monsterImage(m));picks.append(b)}};
 function draw(){
 team.replaceChildren();const weak=new Map();let heal=0;
 saved.team.forEach((id,i)=>{
 const d=detailsById[id],row=el("div","","farm-row");row.append(monsterButton(id),button("移除",()=>{saved.team.splice(i,1);save();draw()}));team.append(row);
 for(const [,v,ns] of d?.resistances.S||[])if(+v<0)for(const n of ns)weak.set(n,(weak.get(n)||0)+1);
 if(skillByName.get(d?.talent)?.rows.some(r=>/恢复.*HP|HP.*恢复/.test(r[2])))heal++
 });
 const common=[...weak].filter(x=>x[1]>=2).map(x=>x.join(" × "));
 analysis.textContent="按 S 体型与原生技能预览 · "+saved.team.length+"/4 ｜ 可学回复 "+heal+" 只 ｜ 共同弱点 "+(common.join("、")||"暂无");q.disabled=saved.team.length>=4
 }
 sp.innerHTML='<h3>技能点分配</h3><label>可用 SP <input type="number" value="200" min="0"></label>';
 const budget=sp.querySelector("input"),total=el("strong"),inputs=[];
 for(let i=0;i<3;i++){
 const grid=el("div","","lab-grid"),sel=choice(grid,"技能组 "+(i+1),["未选",...skillGroups.map(g=>g.name)]),amount=el("input"),label=el("label","分配 SP"),desc=el("p");amount.type="number";amount.min=0;amount.value=0;label.append(amount);grid.append(label);inputs.push({sel,amount,desc});sp.append(grid,desc)
 }
 function calc(){
 let left=Math.max(0,Math.floor(+budget.value));const used=new Set();
 for(const {sel,amount,desc} of inputs){
 const g=skillGroups[+sel.value-1];desc.replaceChildren();if(!g)continue;
 if(used.has(g)){desc.textContent="重复技能组，未计入";continue}used.add(g);
 const max=Math.max(...g.rows.map(r=>+r[0])),val=Math.max(0,Math.min(max,Math.floor(+amount.value)));amount.max=max;left-=val;
 const next=g.rows.find(r=>+r[0]>val);desc.textContent=g.rows.filter(r=>+r[0]<=val).map(r=>r[1]).join("、")+" · "+(next?"再投 "+(next[0]-val)+" 点学 "+next[1]:"已满点");desc.append(button("详情",()=>showSkill(g)))
 }
 total.textContent=left<0?"超出 "+(-left)+" SP":"剩余 "+left+" SP"
 }
 if(saved.sp){budget.value=saved.sp.budget;inputs.forEach(({sel,amount},j)=>{sel.value=saved.sp.picks[j][0];amount.value=saved.sp.picks[j][1]})}sp.oninput=sp.onchange=()=>{calc();saved.sp={budget:+budget.value,picks:inputs.map(({sel,amount})=>[+sel.value,+amount.value])};save()};sp.append(total);view.append(q,picks,team,analysis,sp);calc();draw()
}
const guides=id=>guideDirectory.find(g=>g[2]===id)[3];
const notes={
"how-to-unlock-synthesis":"枯木地区先打通沉默祠堂，再完成 G 组和怪物爷爷事件。两只亲代都练到 10 级后，在复苏的树根处配种。",
"sparkly-monsters":"尚无可靠的闪光判定。想筛性格时，先关自动保存，在树根前手动保存，配种后不满意再从标题读档。",
"shaking-grass-locations":"野外留意随机摇晃的草丛。对草丛浇水，可能拿到道具或触发遇敌。",
"waterwing-can":"初见枯木国王时取得。优先浇活树根和花，也可对灌木或怪物使用。",
"how-to-use-zoom":"觐见国王后学会鲁拉。从地图选城镇或已复苏的树根。灰色树根先去现场浇水。",
weather:"天气随地点固定。找不到目标时，先核对所在区域、白天或夜晚和出没条件。",
"gold-bank":"去枯木镇道具店，按每笔 1000 金币的整数倍存入。出发挑战强敌前先存大额现金。",
"party-wipe-penalty":"全灭会损失随身金币的一半，银行余额保留。遇到明显打不过的野怪时优先撤退。",
"angry-state":"招募失败可能激怒对手。本场无法再对它使用驯服攻击，注意防住下一击。",
"how-to-save":"默认自动保存。需要反复尝试前，到选项关掉自动保存，再从菜单手动存档。结束后记得恢复设置。",
"battle-speed":"先推进至取得浇水壶。在选项调整战斗速度，支持 ZL 的手柄也可在战斗中切换。",
"how-to-change-name":"玩家名从选项修改。怪物改名请看下方原文的菜单示意。",
"voice-and-language-settings":"在声音选项调整语音音量或配音语言。切换文字语言请退回标题界面。",
"dq7-save-data-bonus":"开始游戏时会检查符合条件的存档。奖励为各类种子各一颗，尺寸变更类除外。",
dlc:"找曾经收过的怪物可查鼹鼠迷宫，离线收获看怪物探险队。另两项是金属变化戒指与驯服公园 VIP 卡。",
"cross-save":"游戏不支持跨平台继承进度。手册的 JSON 备份仅转移本工具内的记录。"
};
function sideGuides(){const link=(text,url)=>{const a=el("a",text);a.href="https://gamewith.ai/dragon-quest-monsters-the-withered-world/zh-hans/"+url;return a};
 const b=el("div","","farm"),bar=el("div","","farm-tabs"),out=el("div");b.append(bar,out);$("#reference-tabs").before(b);
 function check(key,t){const row=el("label","","route-check"),n=el("input");n.type="checkbox";n.dataset.record=key;n.checked=!!saved.steps[key];n.onchange=()=>{saved.steps[key]=n.checked;save()};row.append(n,t);return row}
 function show(i){
 out.replaceChildren();const current=bar.children[i].getAttribute("aria-pressed")==="true";[...bar.children].forEach((t,j)=>t.setAttribute("aria-pressed",!current&&j===i));if(current)return;
 const g=guides(["foreign-masters","eggs","tonys-trials"][i]);
 if(i===0){
 const q=el("input"),list=el("div","","farm-scroll");q.placeholder="按怪物名或队伍级别筛选";out.append(el("p","沿生命树之根传送寻找。战斗前手动存档。"),q,list);
 q.oninput=()=>{list.replaceChildren();for(const [rank,names] of g[0][1]){
 if(!norm(rank+names).includes(norm(q.value)))continue;const row=el("div","","farm-match");row.append(el("strong",rank+" 组"));for(const name of names.split(" ")){const m=resolveName(name);row.append(m?monsterButton(m.id):el("span",name))}list.append(row)}};q.oninput();
 for(const [job,detail] of g[5][1].slice(1))out.append(el("p",job+" · "+detail))
 }else if(i===1){
 out.append(el("p","蛋到手就孵化。刷限定技能优先在线共斗。"));
 for(const j of [6,2,3,4,5]){const [h,rs]=g[j];out.append(el("h3",h));for(const cells of rs)if(j===4)for(const name of cells)out.append(check("egg"+name,name));else out.append(el("p",cells.join(" · ")))}
 }else{
 out.append(el("p","枯木城 1 楼接取 · 共 15 题"));const tasks=["夜间到干巴荒野抓多拉奇","龙系占满四格，可用无齿翼龙和幼龙","魔兽系 × 史莱姆系 → 幼崽豹","霍伊米史莱姆 × 龙系 → 龙史莱姆，保留 HP 恢复","准备追加值至少 +2 的怪物","多拉奇的暗之心进化成暗之精髓","准备冷静性格，可用冷静之书","格斗豹 × 恶魔系 → 梅萨拉","把饭团史莱姆练到 40 级学款待","独角兽带全体恢复","红剑、蓝剑练满后配出冰火剑技","食人花 × 弗拉祖勒 → 玫瑰斗士","死亡机器 × 机械暴龙 → 机械龙","两种不同剑技练满配出剑豪 SP","半人马机器，查看四祖试配"];
 tasks.forEach((t,k)=>out.append(check("scout"+k,(k+1)+" · "+t+" ｜ "+g[14][1][k+1][1])))
 }
 out.append(link("查看原文与配图","articles/"+["foreign-masters","eggs","tonys-trials"][i]))
 }
 ;["旅行者","孵蛋","驯服任务"].forEach((s,i)=>bar.append(button(s,()=>show(i))))
}
sideGuides();
function tailored(m){
 const d=detailsById[m.id],s=monsterProfiles[m.id]?.stats;if(!d)return null;
 const b=infoBlock("本体培养要点 · 按图鉴推算");
 if(s?.length){const best=s.slice(0,6).sort((a,b)=>a[2]-b[2])[0];b.append(el("p",best[0]+" 排名 "+best[2]+" / "+best[3]+"，"+(s[2][2]<s[5][2]?"物攻排名较高，可优先比较物理路线。":"智力排名较高，可优先比较咒文路线。")))}
 for(const size of Object.keys(d.resistances)){
 const w=d.resistances[size].filter(r=>+r[1]<0).flatMap(r=>r[2]);if(w.length)b.append(el("p",size+" 体型 · 优先防 "+w.join("、")))
 }
 const trait=d.traits.filter(t=>t[1].startsWith("S")).at(-1);if(trait)b.append(el("p",trait[2]+" · "+trait[0]+"　"+(traitEffects[trait[0]]||"")));
 return b
}
farmPage();
function plannedRecipe(m,available){
 return m.recipes.filter(r=>r.parents).map(r=>{
 const pool={...available};let cost=0;
 for(const id of r.parents){if(pool[id]>0)pool[id]--;else cost+=Math.min(9999,routeCosts.get(id)||100)}
 return {r,cost}
 }).sort((a,b)=>a.cost-b.cost)[0]?.r
}
