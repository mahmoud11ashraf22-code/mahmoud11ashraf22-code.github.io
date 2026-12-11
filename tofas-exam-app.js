"use strict";


const TOTAL_TIME = 40 * 60;
const MCQ_COUNT = QUESTIONS.filter(function(q){return q.type === "mcq";}).length;
const CODE_COUNT = QUESTIONS.length - MCQ_COUNT;
const LETTERS = ["\u0623","\u0628","\u062c","\u062f"];

var state = { idx:0, answers:{}, remaining:TOTAL_TIME, tick:null, submitted:false, startedAt:0 };

function $(id){ return document.getElementById(id); }
function el(tag, cls, txt){ var e = document.createElement(tag); if(cls) e.className = cls; if(txt !== undefined) e.textContent = txt; return e; }
function fmt(s){ var m = Math.floor(s/60), x = s%60; return (m<10?"0":"")+m+":"+(x<10?"0":"")+x; }
function answeredCount(){ var n=0; for(var i=0;i<QUESTIONS.length;i++){ var a=state.answers[i]; if(a!==undefined && a!==null && String(a).trim()!=="") n++; } return n; }
function esc(t){ return String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

/* ---------- exam flow ---------- */
function startExam(){
  $("scr-start").classList.add("hidden");
  $("scr-result").classList.add("hidden");
  $("scr-exam").classList.remove("hidden");
  state.startedAt = Date.now();
  renderQuestion(0);
  state.tick = setInterval(tick, 1000);
  updateTimer();
  window.scrollTo(0,0);
  window.onbeforeunload = function(){ return "\u0627\u0644\u0627\u0645\u062a\u062d\u0627\u0646 \u0644\u0633\u0647 \u0634\u063a\u0627\u0644\u060c \u0645\u062a\u0623\u0643\u062f \u0625\u0646\u0643 \u0639\u0627\u064a\u0632 \u062a\u0642\u0641\u0644 \u0627\u0644\u0635\u0641\u062d\u0629\u061f"; };
}

function tick(){
  state.remaining--;
  updateTimer();
  if(state.remaining <= 0){ clearInterval(state.tick); autoSubmit(); }
}

function updateTimer(){
  var t = $("timer");
  if(!t) return;
  t.textContent = fmt(Math.max(0,state.remaining));
  t.classList.toggle("warn", state.remaining <= 300);
}

function renderQuestion(i){
  state.idx = i;
  var q = QUESTIONS[i];
  var holder = $("qholder");
  holder.innerHTML = "";

  var meta = el("div","qmeta");
  meta.appendChild(el("span", q.type === "code" ? "tag code" : "tag", q.type === "code" ? "\u0645\u0647\u0645\u0629 \u0643\u0648\u062f" : q.topic));
  meta.appendChild(el("span","tag", (i+1) + " / " + QUESTIONS.length));
  holder.appendChild(meta);

  holder.appendChild(el("p","qtext", q.q));

  if(q.showVars){
    var pre0 = el("pre");
    pre0.innerHTML = "<span class='cm'>// \u0645\u0639\u0637\u0649:</span>\n" + esc(q.showVars);
    holder.appendChild(pre0);
  }
  if(q.code){
    var pre = el("pre");
    pre.textContent = q.code;
    holder.appendChild(pre);
  }

  if(q.type === "mcq"){
    var wrap = el("div","opts");
    q.options.forEach(function(opt, oi){
      var b = el("button","opt");
      b.type = "button";
      var k = el("span","k", LETTERS[oi]);
      var v = el("span","v" + (/^[\u0600-\u06FF]/.test(opt) ? " rtl" : ""), opt);
      b.appendChild(k); b.appendChild(v);
      if(state.answers[i] === oi) b.classList.add("sel");
      b.onclick = function(){
        state.answers[i] = oi;
        [].forEach.call(wrap.children, function(c){ c.classList.remove("sel"); });
        b.classList.add("sel");
        updateProgress();
      };
      wrap.appendChild(b);
    });
    holder.appendChild(wrap);
  } else {
    var ta = el("textarea");
    ta.dir = "ltr";
    ta.spellcheck = false;
    ta.placeholder = "// \u0627\u0643\u062a\u0628 \u0627\u0644\u0643\u0648\u062f \u0647\u0646\u0627\u2026";
    ta.value = state.answers[i] || "";
    ta.oninput = function(){ state.answers[i] = ta.value; updateProgress(); };
    holder.appendChild(ta);
    holder.appendChild(el("div","note","\u0627\u0643\u062a\u0628 \u0633\u0637\u0631 \u0623\u0648 \u0623\u0643\u062a\u0631. \u0627\u0644\u0643\u0648\u062f \u0628\u064a\u062a\u0646\u0641\u0651\u0630 \u0641\u064a \u0627\u0644\u0645\u062a\u0635\u0641\u062d \u0639\u0646\u062f \u0627\u0644\u062a\u0633\u0644\u064a\u0645 \u0628\u0633\u060c \u0648\u0645\u0641\u064a\u0634 \u0623\u064a \u062d\u0627\u062c\u0629 \u0628\u062a\u062a\u0628\u0639\u062a \u0644\u0623\u064a \u0633\u064a\u0631\u0641\u0631."));
  }

  var nav = el("div","navrow");
  var prev = el("button","btn ghost","\u0627\u0644\u0633\u0627\u0628\u0642");
  prev.type = "button";
  prev.disabled = (i === 0);
  prev.onclick = function(){ go(i-1); };
  var next = el("button","btn", i === QUESTIONS.length-1 ? "\u0631\u0627\u062c\u0639 \u0627\u0644\u0623\u0633\u0626\u0644\u0629" : "\u0627\u0644\u062a\u0627\u0644\u064a");
  next.type = "button";
  next.onclick = function(){
    if(i === QUESTIONS.length-1){ openMap(); } else { go(i+1); }
  };
  nav.appendChild(prev); nav.appendChild(next);
  holder.appendChild(nav);

  if(i === QUESTIONS.length-1){
    var fin = el("div","finish");
    var b = el("button","btn gold","\u0633\u0644\u0651\u0645 \u0627\u0644\u0627\u0645\u062a\u062d\u0627\u0646");
    b.type = "button";
    b.onclick = function(){ confirmSubmit(); };
    fin.appendChild(b);
    fin.appendChild(el("p","note","\u0645\u0634 \u0647\u062a\u0639\u0631\u0641 \u062a\u0639\u062f\u0651\u0644 \u0628\u0639\u062f \u0627\u0644\u062a\u0633\u0644\u064a\u0645."));
    holder.appendChild(fin);
  }

  $("qcount").textContent = "\u0627\u0644\u0633\u0624\u0627\u0644 " + (i+1) + " \u0645\u0646 " + QUESTIONS.length;
  updateProgress();
  window.scrollTo(0,0);
}

function go(i){
  if(i < 0 || i >= QUESTIONS.length) return;
  renderQuestion(i);
}

function updateProgress(){
  var pct = (answeredCount() / QUESTIONS.length) * 100;
  var bar = $("bar");
  if(bar) bar.style.width = pct + "%";
}

function openMap(){
  var sheet = $("mapsheet");
  sheet.innerHTML = "";
  var back = el("div","sheet");
  var box = el("div","sheetin");
  box.appendChild(el("h3","","\u0631\u0648\u062d \u0644\u0623\u064a \u0633\u0624\u0627\u0644"));
  var g = el("div","grid");
  QUESTIONS.forEach(function(q, i){
    var cls = "gnum";
    if(q.type === "code") cls += " code";
    var a = state.answers[i];
    if(a !== undefined && a !== null && String(a).trim() !== "") cls += " done";
    if(i === state.idx) cls += " cur";
    var b = el("button", cls, String(i+1));
    b.type = "button";
    b.onclick = function(){ closeMap(); go(i); };
    g.appendChild(b);
  });
  box.appendChild(g);
  var cl = el("button","btn ghost","\u0625\u063a\u0644\u0627\u0642");
  cl.type = "button";
  cl.style.marginTop = "14px";
  cl.onclick = closeMap;
  box.appendChild(cl);
  back.appendChild(box);
  back.onclick = function(e){ if(e.target === back) closeMap(); };
  sheet.appendChild(back);
}
function closeMap(){ $("mapsheet").innerHTML = ""; }

function confirmSubmit(){
  closeMap();
  var unanswered = QUESTIONS.length - answeredCount();
  var ov = $("overlay");
  ov.innerHTML = "";
  var back = el("div","overlay");
  var box = el("div","box");
  box.appendChild(el("b","", "\u062a\u0633\u0644\u0651\u0645 \u0627\u0644\u0627\u0645\u062a\u062d\u0627\u0646\u061f"));
  box.appendChild(el("p","", unanswered > 0 ? ("\u0641\u0627\u0636\u0644 " + unanswered + " \u0633\u0624\u0627\u0644 \u0645\u0646 \u063a\u064a\u0631 \u0625\u062c\u0627\u0628\u0629. \u0644\u0648 \u0633\u0644\u0651\u0645\u062a \u062f\u0644\u0648\u0642\u062a\u064a \u0647\u064a\u062a\u062d\u0633\u0628\u0648\u0627 \u063a\u0644\u0637.") : "\u062c\u0627\u0648\u0628\u062a \u0639\u0644\u0649 \u0643\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629. \u062c\u0627\u0647\u0632 \u062a\u0634\u0648\u0641 \u0646\u062a\u064a\u062c\u062a\u0643\u061f"));
  var yes = el("button","btn","\u0623\u064a\u0648\u0647\u060c \u0633\u0644\u0651\u0645");
  yes.type = "button"; yes.style.marginBottom = "9px";
  yes.onclick = function(){ ov.innerHTML = ""; submit(false); };
  var no = el("button","btn ghost","\u0644\u0633\u0647 \u0647\u0631\u0627\u062c\u0639");
  no.type = "button";
  no.onclick = function(){ ov.innerHTML = ""; };
  box.appendChild(yes); box.appendChild(no);
  back.appendChild(box);
  ov.appendChild(back);
}

function autoSubmit(){
  var ov = $("overlay");
  ov.innerHTML = "";
  var back = el("div","overlay");
  var box = el("div","box");
  box.appendChild(el("b","","\u0627\u0646\u062a\u0647\u0649 \u0627\u0644\u0648\u0642\u062a"));
  box.appendChild(el("p","","\u0627\u0644\u0627\u0645\u062a\u062d\u0627\u0646 \u0628\u064a\u062a\u0633\u0644\u0651\u0645 \u062a\u0644\u0642\u0627\u0626\u064a\u064b\u0627. \u0627\u0633\u062a\u0646\u0649 \u062b\u0627\u0646\u064a\u0629 \u0648\u0647\u062a\u0634\u0648\u0641 \u0646\u062a\u064a\u062c\u062a\u0643."));
  back.appendChild(box);
  ov.appendChild(back);
  setTimeout(function(){ ov.innerHTML = ""; submit(true); }, 1600);
}

/* ---------- code runner (sandboxed worker, offline) ---------- */
function runCode(code, vars){
  return new Promise(function(resolve){
    if(!code || !code.trim()){ resolve({ok:true, logs:[]}); return; }
    var names = Object.keys(vars || {});
    var values = names.map(function(n){ return vars[n]; });
    var src = "onmessage=function(e){var logs=[];var c={log:function(){var a=[].slice.call(arguments);logs.push(a.map(function(x){return String(x);}).join(' '));}};" +
      "try{var f=Function.apply(null,['console'].concat(e.data.names).concat([e.data.code]));" +
      "f.apply(null,[c].concat(e.data.values));postMessage({ok:true,logs:logs});}" +
      "catch(err){postMessage({ok:false,error:String(err&&err.message||err)});}};";
    var url, w;
    try {
      url = URL.createObjectURL(new Blob([src], {type:"text/javascript"}));
      w = new Worker(url);
    } catch(err){
      // fallback: run inline (no infinite-loop guard)
      try {
        var logs = [];
        var c = {log:function(){ var a=[].slice.call(arguments); logs.push(a.map(String).join(" ")); }};
        var f = Function.apply(null, ["console"].concat(names).concat([code]));
        f.apply(null, [c].concat(values));
        resolve({ok:true, logs:logs});
      } catch(e2){ resolve({ok:false, error:String(e2 && e2.message || e2)}); }
      return;
    }
    var done = false;
    var timer = setTimeout(function(){
      if(done) return;
      done = true;
      try{ w.terminate(); }catch(e){}
      resolve({ok:false, error:"\u0627\u0644\u0643\u0648\u062f \u0641\u0636\u0644 \u0634\u063a\u0627\u0644 \u0623\u0643\u062a\u0631 \u0645\u0646 \u062b\u0627\u0646\u064a\u062a\u064a\u0646 \u2014 \u064a\u0645\u0643\u0646 \u0639\u0646\u062f\u0643 \u062d\u0644\u0642\u0629 \u0644\u0627 \u0646\u0647\u0627\u0626\u064a\u0629."});
    }, 2000);
    w.onmessage = function(ev){
      if(done) return;
      done = true;
      clearTimeout(timer);
      try{ w.terminate(); }catch(e){}
      resolve(ev.data);
    };
    w.onerror = function(ev){
      if(done) return;
      done = true;
      clearTimeout(timer);
      try{ w.terminate(); }catch(e){}
      resolve({ok:false, error:(ev && ev.message) || "\u062e\u0637\u0623 \u0641\u064a \u062a\u0646\u0641\u064a\u0630 \u0627\u0644\u0643\u0648\u062f"});
    };
    w.postMessage({code:code, names:names, values:values});
    setTimeout(function(){ try{ URL.revokeObjectURL(url); }catch(e){} }, 5000);
  });
}

function normOut(s){
  return String(s).replace(/\r/g,"").split("\n").map(function(l){ return l.trim(); })
    .filter(function(l){ return l !== ""; }).join("\n").trim();
}

/* ---------- grading ---------- */
function submit(timeUp){
  if(state.submitted) return;
  state.submitted = true;
  clearInterval(state.tick);
  window.onbeforeunload = null;
  var used = Math.min(TOTAL_TIME, Math.round((Date.now() - state.startedAt)/1000));
  var results = QUESTIONS.map(function(){ return null; });

  var pending = [];
  QUESTIONS.forEach(function(q, i){
    if(q.type === "mcq"){
      var a = state.answers[i];
      results[i] = { correct: a === q.answer, given: a, ok:true };
    } else {
      pending.push(runCode(state.answers[i] || "", q.vars).then(function(r){
        var out = r.ok ? normOut(r.logs.join("\n")) : "";
        var match = r.ok && q.expected.some(function(e){ return normOut(e) === out; });
        results[i] = { correct: match, given: state.answers[i] || "", output: out, error: r.error || "", ok: r.ok };
      }));
    }
  });

  Promise.all(pending).then(function(){ renderResult(results, used, timeUp); });
}

function renderResult(results, used, timeUp){
  var correct = results.filter(function(r){ return r && r.correct; }).length;
  var total = QUESTIONS.length;
  var pct = Math.round((correct/total)*100);
  var mcqRight = 0, codeRight = 0;
  QUESTIONS.forEach(function(q,i){ if(results[i] && results[i].correct){ if(q.type==="mcq") mcqRight++; else codeRight++; } });

  var verdict, vsub, color;
  if(pct >= 85){ verdict = "\u0645\u0633\u062a\u0648\u0649 \u0645\u0645\u062a\u0627\u0632 \u1f3c6"; vsub = "\u0623\u0633\u0627\u0633\u064a\u0627\u062a \u062c\u0627\u0641\u0627\u0633\u0643\u0631\u064a\u0628\u062a \u0639\u0646\u062f\u0643 \u0642\u0648\u064a\u0629. \u0627\u0644\u062e\u0637\u0648\u0629 \u0627\u0644\u062c\u0627\u064a\u0629: \u0627\u062a\u062f\u0631\u0628 \u0639\u0644\u0649 \u0627\u0644\u0645\u0633\u0627\u0626\u0644 \u0627\u0644\u0645\u0631\u0643\u0651\u0628\u0629."; color = "#16A36A"; }
  else if(pct >= 70){ verdict = "\u0645\u0633\u062a\u0648\u0649 \u0643\u0648\u064a\u0633 \u062c\u062f\u064b\u0627 \u1f44f"; vsub = "\u0623\u0633\u0627\u0633\u0643 \u062b\u0627\u0628\u062a. \u0631\u0627\u062c\u0639 \u0627\u0644\u0623\u062e\u0637\u0627\u0621 \u062a\u062d\u062a \u0648\u0647\u062a\u0648\u0635\u0644 \u0644\u0644\u0645\u0645\u062a\u0627\u0632 \u0628\u0633\u0631\u0639\u0629."; color = "#6C3BDB"; }
  else if(pct >= 50){ verdict = "\u0645\u0633\u062a\u0648\u0649 \u0645\u062a\u0648\u0633\u0637 \u1f4aa"; vsub = "\u0641\u0627\u0647\u0645 \u062c\u0632\u0621 \u0643\u0628\u064a\u0631\u060c \u0648\u0646\u0627\u0642\u0635\u0643 \u062a\u062f\u0631\u064a\u0628 \u0639\u0644\u0649 \u0646\u0642\u0637 \u0645\u0639\u064a\u0651\u0646\u0629. \u0627\u0644\u0634\u0631\u062d \u062a\u062d\u062a \u0628\u064a\u0642\u0648\u0644\u0643 \u0625\u064a\u0647 \u0628\u0627\u0644\u0638\u0628\u0637."; color = "#F4B942"; }
  else { verdict = "\u0645\u062d\u062a\u0627\u062c \u062a\u0631\u0627\u062c\u0639 \u0627\u0644\u0623\u0633\u0627\u0633\u064a\u0627\u062a \u1f4da"; vsub = "\u0645\u062a\u0642\u0644\u0642\u0634\u060c \u062f\u064a \u0623\u0647\u0645 \u0646\u0642\u0637\u0629 \u062a\u0628\u062f\u0623 \u0645\u0646\u0647\u0627. \u0627\u0642\u0631\u0627 \u0634\u0631\u062d \u0643\u0644 \u063a\u0644\u0637\u0629 \u0648\u062c\u0631\u0628 \u062a\u0627\u0646\u064a."; color = "#d93b40"; }

  var R = 74, C = 2 * Math.PI * R;
  var dash = (pct/100) * C;

  var html = "";
  html += '<div class="card">';
  html += '<div class="ring"><div class="ringtxt"><svg width="180" height="180" viewBox="0 0 180 180">'
        + '<circle cx="90" cy="90" r="'+R+'" fill="none" stroke="#ece6fb" stroke-width="13"></circle>'
        + '<circle cx="90" cy="90" r="'+R+'" fill="none" stroke="'+color+'" stroke-width="13" stroke-linecap="round" stroke-dasharray="'+dash+' '+C+'"></circle>'
        + '</svg><div class="ringnum"><b>'+correct+'/'+total+'</b><span>'+pct+'%</span></div></div></div>';
  html += '<div class="verdict">'+verdict+'</div>';
  html += '<p class="vsub">'+vsub+'</p>';
  html += '<div class="stats">'
        + '<div class="stat"><b>'+mcqRight+'/'+MCQ_COUNT+'</b><span>\u0627\u062e\u062a\u064a\u0627\u0631 \u0645\u0646 \u0645\u062a\u0639\u062f\u062f</span></div>'
        + '<div class="stat"><b>'+codeRight+'/'+CODE_COUNT+'</b><span>\u0645\u0647\u0627\u0645 \u0627\u0644\u0643\u0648\u062f</span></div>'
        + '<div class="stat"><b>'+fmt(used)+'</b><span>\u0627\u0644\u0648\u0642\u062a \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645</span></div>'
        + '</div>';
  if(timeUp) html += '<p class="note" style="margin:0 0 14px">\u0627\u0644\u0648\u0642\u062a \u062e\u0644\u0635 \u0648\u0627\u0644\u0627\u0645\u062a\u062d\u0627\u0646 \u0627\u062a\u0633\u0644\u0651\u0645 \u0644\u0648\u062d\u062f\u0647.</p>';
  html += '</div>';

  var wrongs = [];
  QUESTIONS.forEach(function(q,i){ if(!(results[i] && results[i].correct)) wrongs.push(i); });

  html += '<h2 style="font-size:19px;margin:24px 0 12px">\u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u063a\u0644\u0637 ('+wrongs.length+')</h2>';

  if(!wrongs.length){
    html += '<div class="allgood">\u062c\u0627\u0648\u0628\u062a \u0635\u062d \u0639\u0644\u0649 \u0643\u0644 \u0627\u0644\u0623\u0633\u0626\u0644\u0629. \u0646\u062a\u064a\u062c\u0629 \u0643\u0627\u0645\u0644\u0629 \u1f389</div>';
  }

  wrongs.forEach(function(i){
    var q = QUESTIONS[i], r = results[i];
    html += '<div class="wrong">';
    html += '<div class="wnum">\u0633\u0624\u0627\u0644 '+(i+1)+' \u00b7 '+(q.type==="code"?"\u0645\u0647\u0645\u0629 \u0643\u0648\u062f":q.topic)+'</div>';
    html += '<p class="wq">'+esc(q.q)+'</p>';
    if(q.showVars){ html += '<pre><span class="cm">// \u0645\u0639\u0637\u0649:</span>\n'+esc(q.showVars)+'</pre>'; }
    if(q.code){ html += '<pre>'+esc(q.code)+'</pre>'; }

    if(q.type === "mcq"){
      if(r.given === undefined || r.given === null){
        html += '<div class="ansrow bad"><span class="lab">\u0625\u062c\u0627\u0628\u062a\u0643:</span><span class="val">\u0645\u0627\u062c\u0627\u0648\u0628\u062a\u0634</span></div>';
      } else {
        var g = q.options[r.given];
        html += '<div class="ansrow bad"><span class="lab">\u0625\u062c\u0627\u0628\u062a\u0643:</span><span class="val'+(/^[\u0600-\u06FF]/.test(g)?" rtl":"")+'">'+esc(g)+'</span></div>';
      }
      var c = q.options[q.answer];
      html += '<div class="ansrow good"><span class="lab">\u0627\u0644\u0635\u062d:</span><span class="val'+(/^[\u0600-\u06FF]/.test(c)?" rtl":"")+'">'+esc(c)+'</span></div>';
    } else {
      var given = (r.given||"").trim();
      html += '<div class="ansrow bad"><span class="lab">\u0643\u0648\u062f\u0643:</span><span class="val">'+(given?esc(given):"\u0641\u0627\u0636\u064a")+'</span></div>';
      if(r.error){ html += '<div class="ansrow bad"><span class="lab">\u062e\u0637\u0623:</span><span class="val rtl">'+esc(r.error)+'</span></div>'; }
      else if(r.ok){ html += '<div class="ansrow bad"><span class="lab">\u0637\u0644\u0639:</span><span class="val rtl">'+(r.output?esc(r.output):"(\u0645\u0641\u064a\u0634 \u0637\u0628\u0627\u0639\u0629)")+'</span></div>'; }
      html += '<div class="ansrow good"><span class="lab">\u0627\u0644\u0645\u0637\u0644\u0648\u0628:</span><span class="val rtl">'+esc(q.expected[0])+'</span></div>';
    }
    html += '<div class="exp"><b>\u0644\u064a\u0647\u061f </b>'+esc(q.exp)+'</div>';
    html += '</div>';
  });

  html += '<div style="margin-top:22px"><button class="btn" id="btn-retry">\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629</button></div>';
  html += '<div style="margin-top:10px"><button class="btn ghost" id="btn-share">\u0634\u0627\u0631\u0643 \u0627\u0644\u0627\u0645\u062a\u062d\u0627\u0646 \u0645\u0639 \u0635\u062d\u0627\u0628\u0643</button></div>';
  html += '<div class="footer">\u0627\u0645\u062a\u062d\u0627\u0646 \u062a\u062f\u0631\u064a\u0628\u064a \u0645\u062c\u0627\u0646\u064a \u2014 \u0645\u0646 \u063a\u064a\u0631 \u062a\u0633\u062c\u064a\u0644 \u0648\u0645\u0646 \u063a\u064a\u0631 \u0628\u064a\u0627\u0646\u0627\u062a.<br>MAHMOUD STUDY</div>';

  var res = $("scr-result");
  res.innerHTML = html;
  $("scr-exam").classList.add("hidden");
  res.classList.remove("hidden");
  window.scrollTo(0,0);

  $("btn-retry").onclick = function(){
    state = { idx:0, answers:{}, remaining:TOTAL_TIME, tick:null, submitted:false, startedAt:0 };
    $("timer").textContent = fmt(TOTAL_TIME);
    $("timer").classList.remove("warn");
    $("bar").style.width = "0%";
    startExam();
  };
  $("btn-share").onclick = function(){
    var url = location.href.split("#")[0];
    var data = { title:"\u0627\u0645\u062a\u062d\u0627\u0646 \u062a\u062c\u0631\u064a\u0628\u064a \u0641\u064a \u0623\u0633\u0627\u0633\u064a\u0627\u062a JavaScript", text:"\u062c\u0631\u0651\u0628 \u0627\u0645\u062a\u062d\u0627\u0646 \u0664\u0660 \u062f\u0642\u064a\u0642\u0629 \u0641\u064a \u0623\u0633\u0627\u0633\u064a\u0627\u062a \u062c\u0627\u0641\u0627\u0633\u0643\u0631\u064a\u0628\u062a \u0648\u0634\u0648\u0641 \u0645\u0633\u062a\u0648\u0627\u0643", url:url };
    if(navigator.share){ navigator.share(data).catch(function(){}); }
    else {
      var ta = document.createElement("textarea");
      ta.value = url; document.body.appendChild(ta); ta.select();
      try{ document.execCommand("copy"); }catch(e){}
      document.body.removeChild(ta);
      this.textContent = "\u0627\u062a\u0646\u0633\u062e \u0627\u0644\u0644\u064a\u0646\u0643 ";
      var self = this;
      setTimeout(function(){ self.textContent = "\u0634\u0627\u0631\u0643 \u0627\u0644\u0627\u0645\u062a\u062d\u0627\u0646 \u0645\u0639 \u0635\u062d\u0627\u0628\u0643"; }, 1800);
    }
  };
}

/* ---------- init ---------- */
$("btn-start").onclick = startExam;
$("btn-map").onclick = openMap;
document.addEventListener("keydown", function(e){
  if($("scr-exam").classList.contains("hidden")) return;
  if(e.key === "ArrowLeft") go(state.idx+1);
  if(e.key === "ArrowRight") go(state.idx-1);
});
