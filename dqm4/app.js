"use strict";

const $ = (selector) => document.querySelector(selector);
const byId = new Map(catalogue.map((monster) => [monster.id, monster]));
const detailsById = typeof monsterDetails === "undefined" ? {} : monsterDetails;
const byName = new Map(catalogue.map(m => [m.name, m]));
const outgoingRecipes = new Map(catalogue.map(m => [m.id, []]));
function recipeParts(recipe) {
  if (recipe.parents) return {terms: recipe.parents, condition: recipe.condition || "", rank: ""};
  const [formula, condition = ""] = recipe.text.split(" (");
  const rank = condition.match(/其中一方为([A-Z]+)级别/);
  return {terms: formula.split(" × ").map(term => byName.get(term)?.id || term),
    condition: condition.replace(/\)$/, ""), rank: rank?.[1] || ""};
}
for (const result of catalogue) {
  for (const recipe of result.recipes) {
    const parts = recipeParts(recipe);
    for (const current of catalogue) {
      const slot = parts.terms.findIndex(term => term === current.id || term === current.family);
      if (slot < 0) continue;
      const other = parts.terms[1-slot];
      if (parts.rank && current.rank !== parts.rank &&
          !catalogue.some(m => m.rank === parts.rank && (m.id === other || m.family === other))) continue;
      outgoingRecipes.get(current.id).push({result, recipe, parts, slot});
    }
  }
}
const searchable = new Map(catalogue.map((monster) => {
  const detail = detailsById[monster.id];
  return [monster.id, [monster.name, monster.no, detail?.talent,
    ...detail?.traits.map(([name]) => name) || [],
    ...detail?.abilities.map(([, name]) => name) || []].join(" ").normalize("NFKC").toLowerCase()];
}));
const source = "https://gamewith.ai/dragon-quest-monsters-the-withered-world/zh-hans/monsters/";
const storageKey = "dqm4-handbook-v1";
let saved = { targets: [], stock: {}, steps: {} };
try {
  saved = { ...saved, ...JSON.parse(localStorage.getItem(storageKey)) };
} catch {}
const families = new Set();
const ranks = new Set();
let pageNumber = 1;
let mapTarget;
let trail = [];
let currentArea;

function paintStar(star) {
  const active=saved.targets.includes(star.dataset.star);
  star.textContent=active?"★":"☆"; star.classList.toggle("on",active);
  star.setAttribute("aria-pressed",active); star.setAttribute("aria-label",(active?"取消收藏":"收藏")+byId.get(star.dataset.star).name);
}
function syncStars() {
  document.querySelectorAll("[data-star]").forEach(paintStar);
  $("#fav-total").textContent=saved.targets.length;
  $("#owned-total").textContent=Object.values(saved.stock).reduce((sum,n)=>sum+n,0);
}
function save() {
  syncStars();
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
  } catch {}
}

function el(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function button(text, action) {
  const element = el("button", text);
  element.type = "button";
  element.addEventListener("click", action);
  return element;
}

function option(text, value = text) {
  const element = el("option", text);
  element.value = value;
  return element;
}

function switchPage(page) {
  for (const section of document.querySelectorAll("main > section")) {
    section.hidden = section.id !== page;
  }
  for (const tab of document.querySelectorAll("nav button")) {
    tab.setAttribute("aria-pressed", tab.dataset.page === page);
    tab.classList.toggle("active", tab.dataset.page === page);
  }
  window.scrollTo(0,0);
  if(page==="breed")renderPair();if (page === "plan") renderPlan();
  if (page === "skills") renderSkillIndex();
}

function openSheet(dialog) {
  let dock=dialog.querySelector(".sheet-dock");
  if(!dock){
    dock=el("div","","sheet-dock sidebar");
    dialog.append(dock);
    dock.addEventListener("click",event=>{
      const tab=event.target.closest("[data-page]");
      if(tab){dialog.close();switchPage(tab.dataset.page);}
    });
  }
  dock.replaceChildren($(".layout > .sidebar .nav").cloneNode(true));
  dialog.showModal();
}
function monsterImage(monster, eager = false) {
  const image = el("img");
  image.alt = monster.name;
  image.loading = eager ? "eager" : "lazy";
  image.decoding = "async";
  image.src = "portraits/" + encodeURIComponent(monster.id) + ".webp";
  return image;
}

function monsterButton(id) {
  const m = byId.get(id);
  const entry = button("", () => openMonster(id));
  entry.className = "mini-monster";
  const label = el("span");
  label.append(el("strong", m.name), el("small", m.rank + " · " + m.family));
  entry.append(monsterImage(m), label);
  return entry;
}

function portrait(monster, eager = false) {
  const frame = el("span", "", "portrait");
  frame.append(monsterImage(monster, eager));
  return frame;
}

function card(monster, annotation) {
  const familyIndex = ["史莱姆系","龙系","自然系","魔兽系","物质系","恶魔系","僵尸系"].indexOf(monster.family)+1;
  const element = el("article","","monster-card f-"+familyIndex);
  const open = button("", () => openMonster(monster.id));
  open.className = "monster-open";
  const art = el("div","","card-art");
  art.append(monsterImage(monster),el("span",monster.rank,"card-rank"+(["S","SS"].includes(monster.rank)?" high":"")),el("span","NO. "+monster.no,"card-no"));
  const info = el("div","","card-body card-info");
  info.append(el("h3",monster.name),el("div",monster.family,"card-meta"),el("span",annotation || "查看合成材料 →","card-cta"));
  open.replaceChildren(art,info);
  const star = button("", () => {
    if (saved.targets.includes(monster.id)) saved.targets=saved.targets.filter(id=>id!==monster.id);
    else saved.targets.push(monster.id);
    save(); syncStars();
  });
  star.dataset.star=monster.id; star.className="fav";
  paintStar(star); element.append(open,star);
  return element;
}

function renderDex() {
  const query = $("#query").value.normalize("NFKC").trim().toLowerCase().replace(/^no\.?\s*/, "");
  
  const filtered = catalogue.filter((m) => (!families.size || families.has(m.family)) &&
    (!ranks.size || ranks.has(m.rank)) && (!$("#wild").checked || m.locations.length) && searchable.get(m.id).includes(query));
  $("#count").textContent = `${filtered.length} 种怪物`;
  $("#results").replaceChildren(...filtered.slice((pageNumber - 1) * 36, pageNumber * 36).map((m) => card(m)));
  const pages = Math.max(1, Math.ceil(filtered.length / 36));
  $("#page-count").textContent = pageNumber + " / " + pages;
  $("#prev").disabled = pageNumber === 1;
  $("#next").disabled = pageNumber >= pages;

}

const regions = new Map();
for (const monster of catalogue) {
  for (const place of monster.locations) {
    const region = place.region || "其他地点";
    if (!regions.has(region)) regions.set(region, new Map());
    const areas = regions.get(region);
    if (!areas.has(place.area)) areas.set(place.area, []);
    areas.get(place.area).push({ monster, when: place.when });
  }
}

function renderMap() {
  const selected = regions.get($("#region").value);
  currentArea = selected.has(currentArea) ? currentArea : selected.keys().next().value;
  $("#areas").replaceChildren(...Array.from(selected, ([area, entries]) => {
    const chip = button(`${area} · ${entries.length}`, () => {
      currentArea = area;
      renderMap();
    });
    chip.setAttribute("aria-pressed", currentArea === area);
    return chip;
  }));
  $("#area-title").textContent = currentArea;
  $("#spawns").replaceChildren(...selected.get(currentArea).map(({ monster, when }) => {
    const entry = card(monster, when);
    if (monster.id === mapTarget) {
      entry.classList.add("map-target");
      entry.querySelector(".card-info").append(el("strong", "当前查找"));
    }
    return entry;
  }));
}

function goToPlace(place, id) {
  mapTarget = id;
  $("#detail").close();
  $("#region").value = place.region || "其他地点";
  currentArea = place.area;
  switchPage("map");
  renderMap();
  $("#spawns .map-target")?.scrollIntoView({block:"center"});
}

function section(title, open = false) {
  const element = el("details");
  element.open = open;
  element.append(el("summary", title));
  return element;
}

function recipeCard(result, recipe, parts, current, slot = -1) {
  const four = recipe.kind === "4";
  const families = parts.terms.filter(term => !byId.has(term)).length;
  const type = four ? "四体配合" : families === 2 ? "系别配合" : families ? "种族 × 系别" : "固定配合";
  const card = el("article", "", "recipe " + (current ? "recipe-forward" : "recipe-incoming"));
  if(four)card.classList.add("four-layout");const top = el("div", "", "recipe-top");
  top.append(el("span", type));
  if (parts.condition) top.append(el("span", parts.condition, "short"));
  card.append(top, el("div", four ? "祖辈材料" : "亲代材料", "recipe-role"));
  let members;
  parts.terms.forEach((term, i) => {
    if (i === 0 || (four && i === 2)) {
      members = el("div", "", "recipe-members");
      if (four) members.append(el("small", i === 0 ? "第一组" : "第二组"));
      card.append(members);
    } else members.append(el("span", "＋", "operator"));
    if (byId.has(term)) members.append(monsterButton(term));
    else if (current && i === slot) members.append(monsterButton(current.id));
    else {
      const neededRank = current && parts.rank && current.rank !== parts.rank ? " · "+parts.rank+" 级" : "";
      const chip = el("span", "", "mini-monster");
      chip.append(el("strong", term + neededRank));
      members.append(chip);
    }
  });
  const target = el("div", "", "recipe-target");
  target.append(el("span", four ? "两代配合后得到 ↓" : "配合得到 ↓"), monsterButton(result.id));
  card.append(target);
  return card;
}

const preferredRecipe = (monster) => monster.recipes.find((recipe) => recipe.parents && !recipe.condition)
  || monster.recipes.find((recipe) => recipe.parents);

// A known catch is a leaf. Finite positive costs keep the chosen recipe graph acyclic.
const routeCosts = new Map();
const bestRoutes = new Map();
for (const m of catalogue) {
  if (m.locations.length || !m.recipes.some(r=>r.parents)) routeCosts.set(m.id,1);
}
function fixedCost(recipe) {
  return 1 + (recipe.condition ? 1 : 0) + recipe.parents.reduce((cost,id)=>cost+(routeCosts.get(id)??Infinity),0);
}
for (let pass=0;pass<catalogue.length;pass++) {
  let changed=false;
  for (const m of catalogue) for (const recipe of m.recipes) {
    if (!recipe.parents) continue;
    const cost=fixedCost(recipe);
    if (cost < (routeCosts.get(m.id)??Infinity)) {
      routeCosts.set(m.id,cost);bestRoutes.set(m.id,recipe);changed=true;
    }
  }
  if (!changed) break;
}
function connectedRoute(target) {
  const canvas=el("div","","lineage");
  const picks=new Map();
  const summary=el("div","","route-materials");
  function choices(m) {
    const best=bestRoutes.get(m.id);
    return [...m.recipes].sort((a,b)=>Number(b===best)-Number(a===best)||Number(!a.parents)-Number(!b.parents));
  }
  function materials(){
    const counts=new Map();
    function walk(term,path,key){
      const m=byId.get(term);
      if(!m || path.includes(term) || (path.length && !picks.has(key) && (m.locations.length || !bestRoutes.has(term))) || !m.recipes.length){
        counts.set(term,(counts.get(term)||0)+1);return;
      }
      const recipe=choices(m)[picks.get(key)||0];
      recipeParts(recipe).terms.forEach((parent,i)=>walk(parent,[...path,term],key+"/"+i));
    }
    walk(target.id,[],"0");
    summary.replaceChildren(el("h4","基础材料 · 同种合计"));
    for(const [term,count] of counts){const row=el("div","","line");row.append(byId.has(term)?monsterButton(term):el("strong",term),el("span","×"+count));summary.append(row);}
  }
  function junction(label, children) {
    const node=el("li");node.append(el("span",label,"junction"),children);return node;
  }
  function branch(id,path,depth,key) {
    const node=el("li"), monster=byId.get(id);
    if(!monster){node.append(el("span",id,"junction"));return node;}
    const heading=el("div","","lineage-label");
    heading.append(monsterButton(id));node.append(heading);
    const loop=path.includes(id);
    if(loop || !monster.recipes.length){
      const hint=loop?"此路线回到同种怪物":monster.locations[0]?.area || monster.notes[0];
      if(hint)heading.append(el("small",hint));return node;
    }
    const recipes=choices(monster);
    let selected=picks.get(key)||0;
    const contents=el("div","","lineage-children");
    const toggle=button("",()=>setOpen(contents.hidden));heading.append(toggle);node.append(contents);
    toggle.className="tree-toggle";
    function draw(){
      contents.replaceChildren();
      if(recipes.length>1){
        const choices=el("div","","tree-choices");
        recipes.forEach((r,i)=>{
          const pick=button("配方 "+(i+1),()=>{selected=i;for(const k of [...picks.keys()])if(k.startsWith(key+"/"))picks.delete(k);picks.set(key,i);draw();materials();});pick.setAttribute("aria-pressed",i===selected);choices.append(pick);
        });
        contents.append(choices);
      }
      const recipe=recipes[selected], parts=recipeParts(recipe);
      const next=(terms,offset=0)=>{const list=el("ul");terms.forEach((parent,i)=>list.append(branch(parent,[...path,id],depth+1,key+"/"+(i+offset))));return list;};
      if(parts.condition) contents.append(el("small",parts.condition));
      if(recipe.kind==="4"){
        const list=el("ul");list.append(junction("亲代一 · 任意子代",next(parts.terms.slice(0,2))),junction("亲代二 · 任意子代",next(parts.terms.slice(2),2)));contents.append(list);
      }else contents.append(next(parts.terms));
    }
    function setOpen(open){
      contents.hidden=!open;toggle.textContent=open?"−":"＋";toggle.setAttribute("aria-expanded",open);
      toggle.setAttribute("aria-label",(open?"收起":"展开")+monster.name+"的材料");
      if(open&&!contents.children.length)draw();
    }
    setOpen(depth===0 || (depth===1&&!monster.locations.length));return node;
  }
  const root=el("ul");root.append(branch(target.id,[],0,"0"));materials();canvas.append(root,summary);return canvas;
}

function infoBlock(title) {
  const box=el("section","","info-block");
  box.append(el("h3",title));
  return box;
}
function skillStep(points,name,effect) {
  const row=el("div","","skill-node step-row");
  const content=el("div");
  content.append(el("strong",name));
  const roles=abilityRoles[name];
  if(roles?.length) content.append(el("small",roles.join("、"),"step-role"));
  if(effect) content.append(el("p",effect));
  row.append(el("span",points+" SP","step-cost"),content);
  return row;
}
function monsterProfileSections(monster) {
  const data=monsterProfiles[monster.id] || {};
  const stats=section("能力上限");
  if(data.stats?.length){
    const table=el("table","","monster-stats");
    const head=table.createTHead().insertRow();
    for(const label of ["能力","基础上限","资料站排名"])head.append(el("th",label));
    const body=table.createTBody();
    for(const [name,value,rank,total] of data.stats){
      const row=body.insertRow();for(const text of [name,value,rank+" / "+total])row.append(el("td",String(text)));
    }
    const block=infoBlock("基础能力与排名");block.append(table);stats.append(capTool(monster,data.stats),block);
  }else stats.append(el("p","资料页暂无能力上限排名。"));
  const builds=section("推荐培养");
  if(data.stats?.length)builds.append(buildTool(monster,data.stats));if(data.tier)builds.append(el("p","资料站评价 · "+data.tier));
  if(monster.id==="lucifus-eagle-of-death")builds.append(el("p","优先压制怕毒或即死的目标。敏捷配置争取先手；面对控制队，可换用下列 L 体型抗性配置。"));
  for(const [title,variant,rows] of data.builds||[]){
    const block=infoBlock([title,variant].filter(Boolean).join(" · ") || "培养配置"); builds.append(block);
    for(const [label,value] of rows){
      const line=el("div","","info-pair");line.append(el("strong",label));const group=skillByName.get(value);
      if(group)line.append(button(value,()=>showSkill(group,()=>openMonster(monster.id))));
      else line.append(el("span",value));block.append(line);
    }
  }
  if(!data.builds?.length)builds.append(el("p","资料页暂无推荐技能组合。"));
  for(const [heading,rows] of data.advice||[]){
    const block=infoBlock(heading);builds.append(block);
    for(const [name,effect] of rows){
      const line=el("div","","info-pair");const item=itemDirectory.find(i=>i.name===name);
      if(item)line.append(button(name,()=>{ $("#detail").close();switchPage("story");openReference("items",name); }));
      else line.append(el("strong",name));
      line.append(el("span",effect));block.append(line);
    }
  }
  const hint=tailored(monster);if(hint)builds.append(hint);return [stats,builds];
}
function openMonster(id) {
  if (!$("#detail").open) trail = [];
  if (trail.at(-1) !== id) trail.push(id);
  const monster = byId.get(id);
  const dialog = $("#detail");
  const head = el("div", "", "detail-head");
  const title = el("h2", monster.name);
  title.id = "monster-name";
  const identity = el("div", "", "identity");
  identity.append(title);
  if (trail.length > 1) head.append(button("← 返回", () => {
    trail.pop();
    openMonster(trail.at(-1));
  }));
  head.append(identity, button("关闭", () => dialog.close()));
  const path = el("div", "", "trail");
  if (trail.length > 1) trail.forEach((key, index) => {
    if (index) path.append(" › ");
    path.append(button(byId.get(key).name, () => {
      trail.length = index + 1;
      openMonster(key);
    }));
  });
  const actions = el("div", "", "actions");
  const add = button(saved.targets.includes(id) ? "查看配种清单" : "加入目标", () => {
    if (!saved.targets.includes(id)) saved.targets.push(id);
    save();
    dialog.close();
    switchPage("plan");
  });
  const inventory = el("label", "持有 ");
  inventory.append(stockInput(id, false));
  actions.append(add, inventory);
  const method = section("怎么配种", true);
  method.append(...monster.recipes.map(recipe => recipeCard(monster, recipe, recipeParts(recipe))));
  if (!monster.recipes.length) method.append(el("p", "资料索引暂无配方。"));
  const locations = section("入手地点", !monster.recipes.length);
  for (const place of monster.locations) {
    const line = el("p");
    line.append(button([place.region, place.area].filter(Boolean).join(" · "), () => goToPlace(place, id)), ` ${place.when}`);
    locations.append(line);
  }
  for (const note of monster.notes) locations.append(el("p", note));
  if (!monster.locations.length && !monster.notes.length) locations.append(el("p", "暂无已列出的野外点位。"));
  const pts=pointsFor(id);if(pts.length)locations.prepend(button("地图定位 · "+pts.length+" 处",()=>openPins(id)));
  const drops=itemDirectory.filter(i=>i.drops.includes(id));
  if(drops.length){
    locations.append(el("h4","掉落道具"));
    for(const item of drops)locations.append(button(item.name,()=>{$("#detail").close();switchPage("story");openReference("items",item.name);}));
  }
  const route = section("配种树");
  route.append(connectedRoute(monster));
  const children = section("能配出什么");
  const uses = outgoingRecipes.get(id);
  const sortedUses = [...uses].sort((a,b) => Number(!a.recipe.parents)-Number(!b.recipe.parents) ||
    a.parts.terms.filter(t=>!byId.has(t)).length-b.parts.terms.filter(t=>!byId.has(t)).length);
  for (const use of sortedUses) children.append(recipeCard(use.result, use.recipe, use.parts, monster, use.slot));
  if (!uses.length) children.append(el("p", "暂无已收录的后续配方。"));
  const sourceLink = el("a", "查看原始资料");
  sourceLink.href = source + id;
  head.replaceChildren(button(trail.length>1?"← 上一步":"← 返回列表",()=> {
    if(trail.length===1) dialog.close(); else { trail.pop(); openMonster(trail.at(-1)); }
  }),el("span","怎么合成它","muted"),button("×",()=>dialog.close()));
  head.lastChild.className="close"; head.lastChild.setAttribute("aria-label","关闭详情");
  const scroll=el("div","","detail-scroll");
  const profile=el("div","","profile");
  const bio=el("div"); bio.append(el("span",monster.rank+" 级 · 图鉴 "+monster.no,"rank-pill"),title,el("div",[monster.family,monsterProfiles[id]?.size,monsterProfiles[id]?.tier].filter(Boolean).join(" · "),"sub"));
  profile.append(portrait(monster,true),bio);
  actions.className="profile-actions";add.className="btn";
  inventory.className="counter";
  const tabs=el("div","","tabs"); tabs.setAttribute("role","tablist");
  const panel=el("div","","recipe-panel");panel.setAttribute("role","tabpanel");
  const sections=[method,children,route,locations,...combatSections(detailsById[id]),...monsterProfileSections(monster)];
  const names=["怎么合成它","它能合成什么","合成树","入手与位置","能力与特性","技能","抗性","能力上限","推荐培养"];
  const panes=sections.map(item=>Array.from(item.children).slice(1));
  function selectTab(i) {
    [...tabs.children].forEach((item,j)=>{item.classList.toggle("selected",i===j);item.setAttribute("aria-selected",i===j);});
    if (i === 0) {
        panel.replaceChildren(el("h3", names[0]), ...panes[0], el("h3", names[1]), ...panes[1]);
      } else panel.replaceChildren(...panes[i]);
      head.children[1].textContent=names[i];
  }
  names.forEach((name,i)=>{const t=button(name,()=>selectTab(i));t.setAttribute("role","tab");tabs.append(t);});
  selectTab(0);
  scroll.append(path,profile,actions,tabs,panel,sourceLink);
  $("#detail-body").replaceChildren(head,scroll);
  dialog.scrollTop = 0;
  if (!dialog.open) openSheet(dialog);
}

const skillByName = new Map(skillGroups.map(group => [group.name, group]));
const normalizeSkill = text => text.normalize("NFKC").toLowerCase();
const skillSearchText = new Map(skillGroups.map(group => [group, normalizeSkill([group.name,...group.rows.flatMap(row=>row.slice(1))].join(" "))]));
const groupRoles = new Map(skillGroups.map(g=>[g,new Set(g.rows.flatMap(([,name])=>abilityRoles[name] || (/[+＋]\d+/.test(name)?["能力提升"]:traitEffects[name]?["特性"]:[])))]));
const skillFilter = {role:"",training:""};
function drawSkillFilters() {
  const box=$("#skill-filters");box.replaceChildren();
  for(const [key,label,choices] of [["role","用途",["攻击","恢复","辅助","能力提升","特性"]],["training","养成",["可继续进化","可由配种习得","原生持有"]]]) {
    const row=el("div","","facet-row");row.append(el("strong",label));const chips=el("div","","actions");
    for(const choice of ["",...choices]){
      const control=button(choice||"全部",()=>{skillFilter[key]=choice;drawSkillFilters();renderSkillIndex();});
      control.className="facet-choice"+(skillFilter[key]===choice?" active":"");control.setAttribute("aria-pressed",String(skillFilter[key]===choice));chips.append(control);
    }
    row.append(chips);box.append(row);
  }
}
drawSkillFilters();
function renderSkillIndex() {
  const term = normalizeSkill($("#skill-search").value.trim());
  const groups = skillGroups.filter(group => term.split(/\s+/).every(word=>skillSearchText.get(group).includes(word)) &&
    (!skillFilter.role || groupRoles.get(group).has(skillFilter.role)) &&
    (!skillFilter.training || (skillFilter.training==="可继续进化" ? group.next.length : skillFilter.training==="可由配种习得" ? /配种|继承/.test(group.how) : group.owners.length)));
  $("#skill-count").textContent = "找到 " + groups.length + " 个技能组";
  $("#skill-results").replaceChildren(...groups.map(group => {
    const entry = button("", () => showSkill(group));
    entry.className = "skill-card";
    entry.append(el("strong",group.name), el("small",group.rows.length + " 个学习节点 · " + group.rows.slice(0,3).map(row=>row[1]).join(" · ")));
    return entry;
  }));
}
$("#skill-search").addEventListener("input", renderSkillIndex);
function showSkill(group, back) {
  const dialog = $("#detail");
  const header = el("header", "", "detail-head");
  header.append(button("← 返回", back || (()=>dialog.close())),el("span","技能手册","muted"),button("×",()=>dialog.close()));
  const body = el("div","","detail-scroll");
  const title = el("h2",group.name); title.id="monster-name";
  body.append(title);
  const training=infoBlock("养成条件");
  if (group.how) { training.append(el("p",group.how));body.append(training); }
  const owners = group.owners.filter(id=>byId.has(id));
  if (owners.length) {
    const holders=infoBlock("初始持有者");body.append(holders);
    const list = el("div","","actions");
    for (const id of owners) {
      const chip = monsterButton(id);
      chip.addEventListener("click",()=>{trail=[];}, {capture:true});
      list.append(chip);
    }
    holders.append(list);
  }
  const tree=trainingTree(group,back);if(tree)body.append(tree);if (!tree && group.next.length) {
    const evolution=infoBlock("可进化为");body.append(evolution);
    for (const name of group.next) {
      const next = skillByName.get(name);
      evolution.append(next ? button(name,()=>showSkill(next,()=>showSkill(group,back))) : el("span",name));
    }
  }
  const steps=infoBlock("技能点与习得效果");
  for (const [points,name,effect] of group.rows) steps.append(skillStep(points,name,effect));
  body.append(steps);
  const sourceLink=el("a","技能资料来源");
  sourceLink.href="https://gamewith.ai/dragon-quest-monsters-the-withered-world/zh-hans/talents/"+group.slug;
  body.append(sourceLink);
  $("#detail-body").replaceChildren(header,body);
  if(!dialog.open) openSheet(dialog);
}
function combatSections(detail) {
  const traits = section("特性");
  const skills = section("技能与所需点数");
  const resistance = section("弱点与抗性");
  if (detail?.traits.length) {
    const groups=new Map();
    for (const [name,size,level] of detail.traits) {
      if(!groups.has(size)){const block=infoBlock(size);groups.set(size,block);traits.append(block);}
      const row=el("div","","step-row trait-row");
      const content=el("div");content.append(el("strong",name),el("p",traitEffects[name] || "效果资料待补"));
      row.append(el("span",level,"step-cost"),content);groups.get(size).append(row);
    }
  } else traits.append(el("p", "暂无已收录特性。"));
  if (detail?.talent) {
    const group = skillByName.get(detail.talent);
    if (group) skills.append(button(detail.talent + " · 查看技能养成", () => showSkill(group, () => openMonster(trail.at(-1)))));
    else skills.append(el("p", detail.talent));
    const block=infoBlock("技能点与习得效果");
    for(const [points,name,effect] of group?.rows || detail.abilities) block.append(skillStep(points,name,effect));
    skills.append(block);
  } else skills.append(el("p", "暂无已收录技能。"));
  const sizes = Object.keys(detail?.resistances || {});
  if (sizes.length) {
    const controls = el("div", "", "actions");
    const result = el("div");
    function show(size) {
      for (const control of controls.children) control.setAttribute("aria-pressed", control.dataset.size === size);
      result.replaceChildren(resistanceTool(detail.resistances[size]),resistPlan(detail.resistances[size]),...detail.resistances[size].map(([label, value, elements]) =>
        {const block=infoBlock(label+" "+value);const tags=el("div","","res-tags");tags.append(...elements.map(name=>el("span",name)));block.append(tags);return block;}));
    }
    for (const size of sizes) {
      const control = button(`${size} 体型`, () => show(size));
      control.dataset.size = size;
      controls.append(control);
    }
    resistance.append(controls, result);
    show(sizes[0]);
  } else resistance.append(el("p", "暂无已收录抗性。"));
  return [traits, skills, resistance];
}

function missingMaterials() {
  const available = { ...saved.stock };
  const missing = new Map();
  function allocate(id, path = []) {
    if (available[id] > 0) {
      available[id]--;
      return;
    }
    const monster = byId.get(id);
    const recipe = plannedRecipe(monster,available);
    if (recipe && !monster.locations.length && !path.includes(id)) {
      for (const parent of recipe.parents) allocate(parent, [...path, id]);
    } else missing.set(id, (missing.get(id) || 0) + 1);
  }
  for (const target of saved.targets) allocate(target);
  return missing;
}

function stockInput(id, refresh = true) {
  const quantity = el("input");
  quantity.type = "number";
  quantity.min = "0";
  quantity.max = "999";
  quantity.value = saved.stock[id] || 0;
  quantity.setAttribute("aria-label", `${byId.get(id).name}持有数量`);
  quantity.addEventListener("change", () => {
    historyStock();saved.stock[id] = Math.min(999, Math.max(0, Math.trunc(Number(quantity.value) || 0)));
    save();
    if (refresh) renderPlan();
  });
  return quantity;
}

function renderPlan() { if(mode!==0)farmPage();
  const targets = saved.targets.map((id) => {
    const row = el("div", "", "line");
    row.append(monsterButton(id), button("移除", () => {
      saved.targets = saved.targets.filter((target) => target !== id);
      save();
      renderPlan();
    }));
    return row;
  });
  $("#targets").replaceChildren(...(targets.length ? targets : [el("p", "还没有目标。")]));
  const missing = missingMaterials();
  const ids = new Set([...missing.keys(), ...Object.keys(saved.stock).filter((id) => saved.stock[id] && byId.has(id))]);
  $("#materials").replaceChildren(el("p", "按清单顺序扣除持有数量。可抓的先列为抓捕素材，其余优先利用已有指定素材，再按路线成本估算。", "muted"),
    ...Array.from(ids, (id) => {
      const row = el("div", "", "line");
      const location = byId.get(id).locations[0];
      row.append(monsterButton(id), el("span",missing.has(id)?"缺 "+missing.get(id)+(location?" · "+location.area:""):"持有"), stockInput(id));
      return row;
    }));
  if (saved.targets.length && !missing.size) $("#materials").append(el("p", "素材已齐。"));
}

function pairReason(recipe, a, b) {
  if (recipe.kind === "4") return "";
  if (recipe.parents) {
    const [x, y] = recipe.parents;
    return recipe.parents.length === 2 && ((a.id === x && b.id === y) || (a.id === y && b.id === x))
      ? recipe.condition || "指定亲代" : "";
  }
  const match = recipe.text?.match(/^([^×()]+) × ([^×()]+?)(?: [(]其中一方为([A-Z]+)级别[)])?$/u);
  if (!match) return "";
  const [, left, right, rank] = match;
  if (rank && a.rank !== rank && b.rank !== rank) return "";
  const fits = (monster, term) => monster.name === term.trim() || monster.family === term.trim();
  return (fits(a, left) && fits(b, right)) || (fits(b, left) && fits(a, right)) ? recipe.text : "";
}
let chosenParents=[null,null];for(const [sel,n] of [["#two",2],["#four",4],["#clearPair",0]])$(sel).onclick=()=>{chosenParents=Array(n||chosenParents.length).fill(null);renderPair()};
let pickSlot=0;
function renderPicker() {
  const term=$("#pick-search").value.normalize("NFKC").trim();
  const list=catalogue.filter(m=>[m.name,m.no,m.family].some(text=>text.includes(term)));
  $("#pick-list").replaceChildren(...list.map(m=>{
    const entry=button("",()=>{chosenParents[pickSlot]=m;$("#picker").close();renderPair();});
    entry.className="mini-monster";entry.append(monsterImage(m),el("strong",m.name),el("small",m.no+" · "+m.rank));return entry;
  }));
  if(!list.length) $("#pick-list").append(el("p","没有匹配的怪物"));
}
$("#pick-close").onclick=()=>$("#picker").close();
$("#pick-search").oninput=renderPicker;
function renderPair() {
  const [a,b]=chosenParents,four=chosenParents.length===4;
  $("#four").setAttribute("aria-pressed",four);$("#two").setAttribute("aria-pressed",!four);
  $("#pair-results").className=four?"four-list":"catalog";
  $("#parent-fields").replaceChildren(...chosenParents.map((m,i)=>{
    const field=el("div","","parent-field");field.append(el("span",four?"祖辈 "+(i+1):i?"亲代二":"亲代一"));
    const pick=button("",()=>{pickSlot=i;$("#pick-title").textContent="选择怪物";$("#pick-search").value="";renderPicker();openSheet($("#picker"));});
    pick.className="parent-select";if(m) pick.append(monsterImage(m));
    pick.append(el("strong",m?.name || "选择怪物"),el("b",m?"更换 ▾":"搜索 ▾"));field.append(pick);if(m)field.append(button("移除",()=>{chosenParents[i]=null;renderPair()}));return field;
  }));
  const matches=[];
  if(four)return fourResults();
  if(a&&b) for(const monster of catalogue){
    const reason=monster.recipes.map(recipe=>pairReason(recipe,a,b)).find(Boolean);
    if(reason)matches.push(card(monster,reason));
  }
  $("#pair-results").replaceChildren(...matches);
  $("#pair-status").textContent=a&&b ? a.name+" × "+b.name+" · 已收录配方匹配 "+matches.length+" 种" : "请选择两只亲代";
}
renderPair();
for (const tab of document.querySelectorAll("nav button")) {
  tab.addEventListener("click", () => switchPage(tab.dataset.page));
}
function drawFacets() {
  for (const [key, selected, container] of [["family",families,"#families"],["rank",ranks,"#ranks"]]) {
    const values = [...new Set(catalogue.map(m => m[key]))];
    if (key === "rank") values.sort((a,b)=> "GFEDCBASX".indexOf(a[0]) - "GFEDCBASX".indexOf(b[0]) || a.length-b.length);
    $(container).replaceChildren(...["",...values].map(value => {
      const chip = button(value || "全部", () => {
        const wasActive = selected.has(value);
        if (!$("#multi").checked || !value) selected.clear();
        if (value && !wasActive) selected.add(value); else selected.delete(value);
        pageNumber = 1; drawFacets(); renderDex();
      });
      chip.className = "facet-choice" + ((value ? selected.has(value) : !selected.size) ? " active" : "");
      chip.setAttribute("aria-pressed",chip.classList.contains("active"));
      chip.append(el("small",String(value ? catalogue.filter(m=>m[key]===value).length : catalogue.length)));
      return chip;
    }));
  }
}
drawFacets();
$("#goto-pair").onclick = () => switchPage("breed");
$("#multi").onchange = () => {
  if (!$("#multi").checked) for (const set of [families,ranks]) for (const value of [...set].slice(1)) set.delete(value);
  pageNumber=1; drawFacets(); renderDex();
};
$("#advanced-toggle").onclick = () => {
  $("#extra").hidden = !$("#extra").hidden;
  $("#advanced-toggle").setAttribute("aria-expanded", !$("#extra").hidden);
};
$("#wild").onchange = () => {pageNumber=1; renderDex();};
for (const region of regions.keys()) $("#region").append(option(region));
$("#region").addEventListener("change", renderMap);
$("#query").addEventListener("input", () => { pageNumber = 1; renderDex(); });

for (const [selector, delta] of [["#prev", -1], ["#next", 1]]) {
  $(selector).addEventListener("click", () => {
    pageNumber += delta;
    renderDex();
    $("#count").scrollIntoView({block: "start"});
  });
}
for (const step of document.querySelectorAll("[data-step]")) {
  step.checked = !!saved.steps[step.dataset.step];
  step.addEventListener("change", () => {
    saved.steps[step.dataset.step] = step.checked;
    save();
  });
}
switchPage("dex");
renderDex();
renderMap();

syncStars();

let referenceMode="story-steps";
function openReference(mode,term=""){
  referenceMode=mode;
  document.querySelectorAll("#reference-tabs button").forEach(b=>{b.classList.toggle("selected",b.dataset.ref===mode);b.setAttribute("aria-pressed",b.dataset.ref===mode);});
  $("#story-steps").hidden=mode!=="story-steps";$("#reference-search").hidden=mode==="story-steps";
  if(mode==="story-steps")return;
  const cats=mode==="items"?itemDirectory.map(i=>i.category):guideDirectory.map(g=>g[0]);
  $("#ref-category").replaceChildren(option("全部分类",""),...Array.from(new Set(cats),c=>option(c)));
  $("#ref-term").value=term;renderReference();
}
function renderReference(){
  const term=normalizeSkill($("#ref-term").value.trim()),category=$("#ref-category").value;
  const base="https://gamewith.ai/dragon-quest-monsters-the-withered-world/zh-hans/";
  const link=(text,url)=>{const a=el("a",text);a.href=base+url;return a;};
  const nodes=[];
  if(referenceMode==="guides"){
    for(const [cat,name,slug,tables] of guideDirectory) {
      if(category && category!==cat)continue;
      if(term && !normalizeSkill([name,cat,...tables.flat(3)].join(" ")).includes(term))continue;
      const entry=section(name+" · "+cat);
      if(notes[slug])entry.append(el("p",notes[slug]));entry.append(link("原文与配图","articles/"+slug));
      entry.addEventListener("toggle",()=>{
        if(!entry.open||entry.dataset.loaded)return;
        entry.dataset.loaded="yes";
        for(const [heading,rows] of tables){
          const wrapper=el("div","","ref-table");const table=el("table","","monster-stats");
          if(heading)entry.append(el("h4",heading));
          for(const cells of rows){const row=table.insertRow();for(const cell of cells)row.append(el("td",cell));}
          wrapper.append(table);entry.append(wrapper);
        }
      });
      nodes.push(entry);
    }
  }else{
    for(const item of itemDirectory){
      const names=item.drops.map(id=>byId.get(id)?.name||"");
      if((category&&category!==item.category)||!normalizeSkill([item.name,item.effect,item.method,...item.places,...names].join(" ")).includes(term))continue;
      const entry=section(item.name+" · "+item.category,term===normalizeSkill(item.name));
      entry.append(el("p",item.effect),el("p","来源："+(item.method||"详见资料页")));
      for(const place of item.places)entry.append(el("p",place));
      const holders=item.drops.filter(id=>byId.has(id));
      if(holders.length){entry.append(el("h4","掉落怪物"));const chips=el("div","","actions");chips.append(...holders.map(id=>monsterButton(id)));entry.append(chips);}
      entry.append(link("道具资料","items/"+item.slug));nodes.push(entry);
    }
  }
  $("#ref-count").textContent="找到 "+nodes.length+" 条";$("#ref-list").replaceChildren(...nodes);
}
for(const tab of document.querySelectorAll("#reference-tabs button"))tab.onclick=()=>openReference(tab.dataset.ref);
$("#ref-term").oninput=renderReference;$("#ref-category").onchange=renderReference;openReference("story-steps");

