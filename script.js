// ---------- Word lists (add your own words to make it smarter!) ----------
const POSITIVE = ["great","amazing","brilliant","excellent","gripping","stunning","beautiful","fantastic","masterpiece","wonderful","love","loved","enjoyed","fun","funny","powerful","moving","touching","superb","outstanding","engaging","thrilling","entertaining","perfect","impressive","charming","hilarious","captivating","memorable","clever","fresh","emotional","best","good","strong","solid","tight","smart","bold"];
const NEGATIVE = ["boring","slow","predictable","weak","bad","terrible","awful","disappointing","dull","messy","confusing","cliche","cliched","forgettable","overlong","bland","flat","clumsy","annoying","worst","poor","lazy","pointless","shallow","unconvincing","tedious","rushed","cheesy","mediocre","overrated","stiff","lacking","hate","hated"];
const NEGATORS = ["not","no","never","hardly","isnt","wasnt","dont","didnt","cant","without"];

// Plot-idea mode: keyword -> [type, hint]
const PLOT_HINTS = {
  twist:["p","A twist ending can keep audiences talking."], revenge:["p","Revenge gives the hero a clear, emotional goal."],
  hero:["p","A hero with a clear goal is easy to root for."], love:["p","A love story widens the audience."],
  mystery:["p","Mystery keeps viewers guessing till the end."], heist:["p","Heist plots are exciting and well loved."],
  "time travel":["c","Time travel is easy to get plot holes in."], alien:["c","Alien stories risk feeling like many others."],
  chosen:["c","'Chosen one' plots can feel cliched."], zombie:["c","Zombie films are crowded; you need a fresh angle."],
  amnesia:["c","Amnesia is an overused plot device."], prophecy:["c","Prophecies can make the story predictable."]
};

const SAMPLE = "The cinematography is stunning and the lead performance is brilliant. The first half is gripping and the soundtrack is beautiful. However, the second act is slow and the villain is predictable. The ending feels rushed and a few jokes are cheesy. Overall it is an entertaining film with a strong emotional core.";

// ---------- Element shortcuts ----------
const $ = id => document.getElementById(id);
let mode = "review";
let lastSummary = "";

// ---------- Helpers ----------
const esc = s => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const clean = w => w.toLowerCase().replace(/[^a-z]/g,"");

// Returns +1, -1 or 0 for the word at position i (handles "not good" => negative)
function wordScore(words, i){
  const w = clean(words[i]);
  let s = POSITIVE.includes(w) ? 1 : NEGATIVE.includes(w) ? -1 : 0;
  if(s !== 0){
    const before = [words[i-1], words[i-2]].filter(Boolean).map(clean);
    if(before.some(b => NEGATORS.includes(b))) s = -s;
  }
  return s;
}
function sentenceScore(sentence){
  const words = sentence.split(/\s+/);
  return words.reduce((sum,_,i) => sum + wordScore(words,i), 0);
}

// ---------- Main analysis ----------
function analyzeReview(text){
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).map(s=>s.trim()).filter(s=>s.length>3);
  const scored = sentences.map(s => ({s, score: sentenceScore(s)}));
  const pros = scored.filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.s);
  const cons = scored.filter(x=>x.score<0).sort((a,b)=>a.score-b.score).slice(0,3).map(x=>x.s);
  const posTotal = scored.filter(x=>x.score>0).reduce((t,x)=>t+x.score,0);
  const negTotal = scored.filter(x=>x.score<0).reduce((t,x)=>t-x.score,0);
  const ratio = (posTotal+1)/(posTotal+negTotal+2);          // 0..1
  const rating = Math.round((1 + ratio*4)*2)/2;               // 1..5 in half steps
  return {pros, cons, ratio, rating};
}
function analyzePlot(text){
  const lower = text.toLowerCase();
  const pros=[], cons=[];
  for(const key in PLOT_HINTS){
    if(lower.includes(key)) (PLOT_HINTS[key][0]==="p"?pros:cons).push(PLOT_HINTS[key][1]);
  }
  if(text.split(/\s+/).length < 15) cons.push("The idea is short. Add more detail about the characters and the ending.");
  if(!pros.length) pros.push("Add a clear hero, goal or twist to give the idea a strong hook.");
  const ratio = (pros.length+1)/(pros.length+cons.length+2);
  return {pros, cons, ratio, rating: Math.round((1+ratio*4)*2)/2};
}

// ---------- Rendering ----------
function drawStars(rating){
  const box = $("stars"); box.innerHTML = "";
  for(let i=1;i<=5;i++){
    const star = document.createElement("span");
    star.className = "star"; star.textContent = "★";
    const fill = document.createElement("span");
    fill.className = "fill"; fill.textContent = "★";
    star.appendChild(fill); box.appendChild(star);
    const pct = Math.max(0, Math.min(1, rating-(i-1)))*100;
    setTimeout(()=>{ fill.style.width = pct+"%"; }, 80*i);   // fills in one by one
  }
}
function highlight(text){
  return esc(text).replace(/[A-Za-z']+/g, (w, offset, str) => {
    const words = [w];
    const s = wordScore(words,0);
    return s>0 ? `<mark class="p">${w}</mark>` : s<0 ? `<mark class="n">${w}</mark>` : w;
  });
}
function fillList(id, items, emptyMsg){
  const ul = $(id); ul.innerHTML = "";
  (items.length?items:[emptyMsg]).forEach(t=>{ const li=document.createElement("li"); li.textContent=t; ul.appendChild(li); });
}
function show(text, r){
  $("result").classList.remove("hidden");
  drawStars(r.rating);
  const label = r.rating>=4 ? "Loved it" : r.rating>=3 ? "Mixed to good" : r.rating>=2 ? "Mostly negative" : "Not recommended";
  $("ratingText").textContent = `${r.rating} / 5 · ${label}`;
  $("meterFill").style.left = (r.ratio*100)+"%";
  fillList("pros", r.pros, "No clear positives found.");
  fillList("cons", r.cons, "No clear negatives found.");
  $("highlightWrap").classList.toggle("hidden", mode==="plot");
  $("highlighted").innerHTML = highlight(text);
  lastSummary = `Rating: ${r.rating}/5\n\nPros:\n${r.pros.map(p=>"- "+p).join("\n")}\n\nCons:\n${r.cons.map(c=>"- "+c).join("\n")}`;
}

// ---------- History (LocalStorage) ----------
function getHistory(){ try{ return JSON.parse(localStorage.getItem("mrs-history")||"[]"); }catch(e){ return []; } }
function saveHistory(item){
  const list = [item, ...getHistory().filter(h=>h.text!==item.text)].slice(0,5);
  try{ localStorage.setItem("mrs-history", JSON.stringify(list)); }catch(e){}
  renderHistory();
}
function renderHistory(){
  const list = getHistory(), ul = $("history");
  ul.innerHTML = ""; $("historyEmpty").classList.toggle("hidden", list.length>0);
  list.forEach(h=>{
    const li = document.createElement("li");
    li.innerHTML = `<span>${esc(h.text.slice(0,60))}${h.text.length>60?"...":""}</span><span>${h.rating} ★</span>`;
    li.onclick = ()=>{ setMode(h.mode); $("text").value=h.text; run(); };
    ul.appendChild(li);
  });
}

// ---------- Actions ----------
function setMode(m){
  mode = m;
  $("modeReview").classList.toggle("active", m==="review");
  $("modePlot").classList.toggle("active", m==="plot");
  $("text").placeholder = m==="review" ? "Paste a movie review here..." : "Describe your movie idea, e.g. A hero seeks revenge after a twist...";
}
function run(){
  const text = $("text").value.trim();
  $("error").textContent = "";
  if(text.split(/\s+/).length < 5){
    $("error").textContent = "Add at least one full sentence (5+ words) to summarize.";
    return;
  }
  const r = mode==="review" ? analyzeReview(text) : analyzePlot(text);
  show(text, r);
  saveHistory({text, mode, rating:r.rating});
}
$("summarize").onclick = run;
$("modeReview").onclick = ()=>setMode("review");
$("modePlot").onclick = ()=>setMode("plot");
$("sample").onclick = ()=>{ setMode("review"); $("text").value = SAMPLE; run(); };
$("clear").onclick = ()=>{ $("text").value=""; $("error").textContent=""; $("result").classList.add("hidden"); };
$("clearHistory").onclick = ()=>{ try{localStorage.removeItem("mrs-history");}catch(e){} renderHistory(); };
$("copy").onclick = ()=>{
  navigator.clipboard.writeText(lastSummary).then(()=>{ $("copy").textContent="Copied"; setTimeout(()=>$("copy").textContent="Copy summary",1500); });
};
renderHistory();
