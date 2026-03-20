// ── STATE ──────────────────────────────────────────────────
const state = {
  totalSeconds: 30*60, segmentSeconds: 15*60,
  remainingSeconds: 30*60, elapsedSeconds: 0,
  running: false, intervalTimer: null,
  segElapsed: 0, segActive: 0, segAway: 0, tabSwitchCount: 0,
  lastActivity: Date.now(), segments: [],
  stream: null, videoEl: null, tfModel: null, detectionInterval: null,

  // ── PENALTY FLAGS — each triggers only ONCE per event ──
  isFaceAbsent: false,       // true = face currently not visible
  isHeadTurned: false,       // true = head currently turned away
  faceAbsentPenaltyGiven: false,  // penalty already counted for this absence
  headTurnPenaltyGiven: false,    // penalty already counted for this turn

  sessionId: null, userId: null, breakTimer: null
};
let progressChart = null;

// ── INIT ───────────────────────────────────────────────────
(async () => {
  try {
    const res = await fetch('/api/dashboard/user');
    if (res.ok) { const d = await res.json(); state.userId = d.userId; loadProgress('today'); }
    else { window.location.href = '/login'; }
  } catch { window.location.href = '/login'; }
})();

// ── HELPERS ────────────────────────────────────────────────
function fmt(s) { return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }

function log(msg) {
  const d = document.createElement('div');
  d.textContent = '['+new Date().toLocaleTimeString()+'] '+msg;
  document.getElementById('liveLog').prepend(d);
}

function updateUI() {
  document.getElementById('remaining').textContent  = fmt(state.remainingSeconds);
  document.getElementById('elapsed').textContent    = fmt(state.elapsedSeconds);
  document.getElementById('segActive').textContent  = Math.floor(state.segActive)+'s';
  document.getElementById('segAway').textContent    = Math.floor(state.segAway)+'s';
  document.getElementById('tabSwitches').textContent = state.tabSwitchCount;

  const sessPct = Math.min(100, Math.round((state.elapsedSeconds/state.totalSeconds)*100));
  const segPct  = Math.min(100, Math.round((state.segElapsed/state.segmentSeconds)*100));
  document.getElementById('sessionBar').style.width  = sessPct+'%';
  document.getElementById('segmentBar').style.width  = segPct+'%';
  document.getElementById('sessionPct').textContent  = sessPct+'%';
  document.getElementById('segmentPct').textContent  = segPct+'%';
}

function resetSegment() {
  state.segElapsed = state.segActive = state.segAway = state.tabSwitchCount = 0;
  state.faceAbsentPenaltyGiven = false;
  state.headTurnPenaltyGiven   = false;
}

function focusScore(p) { return Math.max(0, 100 - p*5); }

// ── SESSION ────────────────────────────────────────────────
async function startSession() {
  if (state.running) return;
  state.totalSeconds    = Math.max(60, parseInt(document.getElementById('totalMinutes').value)*60);
  state.segmentSeconds  = Math.max(30, parseInt(document.getElementById('segmentMinutes').value)*60);
  state.remainingSeconds = state.totalSeconds;
  state.elapsedSeconds  = 0;
  state.running = true;
  state.segments = [];
  resetSegment();

  if (state.userId) {
    try {
      const r = await fetch('/api/focus/session',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({totalMinutes:Math.round(state.totalSeconds/60),segmentMinutes:Math.round(state.segmentSeconds/60),studentId:state.userId})});
      const d = await r.json(); state.sessionId = d.sessionId;
      log('Session created (ID: '+state.sessionId+')');
    } catch { log('WARNING: Could not save session'); }
  }
  updateUI();
  log('Session started — '+Math.round(state.totalSeconds/60)+' min total');
  state.intervalTimer = setInterval(tick, 1000);
}

function pauseSession() {
  if (!state.running) return;
  clearInterval(state.intervalTimer); state.running = false; log('Paused');
}

function resetSession() {
  if (!confirm('Reset session?')) return;
  clearInterval(state.intervalTimer);
  state.running = false; state.intervalTimer = null;
  state.remainingSeconds = state.totalSeconds; state.elapsedSeconds = 0;
  state.segments = []; resetSegment(); updateUI();
  document.getElementById('results').innerHTML = ''; log('Reset');
}

function tick() {
  state.remainingSeconds = Math.max(0, state.remainingSeconds-1);
  state.elapsedSeconds  += 1;
  state.segElapsed      += 1;

  // Determine away status
  let isAway;
  if (state.stream && state.tfModel) {
    isAway = state.isFaceAbsent || state.isHeadTurned;
  } else {
    const idle = Date.now()-state.lastActivity > 10000;
    isAway = !(!document.hidden && document.hasFocus()) || idle;
  }
  if (isAway) state.segAway++; else state.segActive++;
  updateUI();

  if (state.segElapsed >= state.segmentSeconds || state.remainingSeconds <= 0) {
    finalizeSegment();
    if (state.remainingSeconds <= 0) { finishSession(); }
    else {
      const breakMin = parseInt(document.getElementById('intervalOptions').value);
      if (breakMin > 0) {
        const allowed = Math.min(breakMin, Math.floor(state.remainingSeconds/60));
        if (allowed > 0) { log('Auto break: '+allowed+' min'); runBreakTimer(allowed); return; }
      }
      resetSegment(); log('Next segment started');
    }
  }
}

async function finalizeSegment() {
  const score = focusScore(state.tabSwitchCount);
  const seg = { index:state.segments.length+1, segLength:state.segElapsed, active:state.segActive, away:state.segAway, tabSwitches:state.tabSwitchCount, score };
  state.segments.push(seg);
  const cls = score>=80?'high':score>=50?'medium':'low';
  const el = document.createElement('div');
  el.className = 'result-item';
  el.innerHTML = '<strong>Segment '+seg.index+':</strong> Active '+seg.active+'s | Away '+seg.away+'s | Penalties '+seg.tabSwitches+' | Score <span class="score-pill '+cls+'">'+score+'/100</span>';
  document.getElementById('results').prepend(el);
  log('Segment '+seg.index+' done — score '+score);

  if (state.sessionId && state.userId) {
    try {
      await fetch('/api/focus/segment',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({sessionId:state.sessionId,segIndex:seg.index,segLengthS:seg.segLength,activeS:seg.active,awayS:seg.away,tabSwitches:seg.tabSwitches,score})});
    } catch { log('ERROR: Could not save segment'); }
  }
}

async function finishSession() {
  clearInterval(state.intervalTimer); state.running = false;
  let totalLen=0, weighted=0;
  for (const s of state.segments) { totalLen+=s.segLength; weighted+=s.score*s.segLength; }
  const overall = totalLen>0 ? Math.round(weighted/totalLen) : 0;
  const summary = document.createElement('div');
  summary.className = 'result-item';
  summary.innerHTML = '<strong>🏁 Session complete!</strong> Segments: '+state.segments.length+' | Overall score: <strong>'+overall+'/100</strong>';
  document.getElementById('results').prepend(summary);
  log('Session complete — overall score '+overall);

  if (state.sessionId && state.userId) {
    try {
      await fetch('/api/focus/session/complete',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({sessionId:state.sessionId,overallScore:overall})});
      // Refresh progress chart after session
      loadProgress('today');
    } catch { log('ERROR: Could not complete session'); }
  }
  document.getElementById('modalBreakInput').value = parseInt(document.getElementById('intervalOptions').value)||5;
  document.getElementById('breakModal').style.display = 'flex';
}

// ── BREAK ──────────────────────────────────────────────────
function startBreak() {
  const mins = Math.max(1, parseInt(document.getElementById('modalBreakInput').value)||5);
  closeModal(); runBreakTimer(mins);
}

function runBreakTimer(mins) {
  clearInterval(state.intervalTimer); state.running = false;
  document.getElementById('breakOverlay').style.display = 'flex';
  let left = mins*60;
  document.getElementById('breakCountdown').textContent = fmt(left);
  state.breakTimer = setInterval(() => {
    left--;
    document.getElementById('breakCountdown').textContent = fmt(left);
    if (left <= 0) {
      clearInterval(state.breakTimer);
      document.getElementById('breakOverlay').style.display = 'none';
      resetSegment(); state.running = true;
      state.intervalTimer = setInterval(tick,1000);
      log('Break ended — resuming');
    }
  }, 1000);
}

function closeModal() { document.getElementById('breakModal').style.display = 'none'; }

// ── PENALTY HELPERS — called from detection ───────────────
// Face: penalty +1 only when face FIRST disappears (not every frame)
function onFaceAbsent() {
  state.isFaceAbsent = true;
  if (!state.faceAbsentPenaltyGiven) {
    state.tabSwitchCount++;
    state.faceAbsentPenaltyGiven = true;
    document.getElementById('tabSwitches').textContent = state.tabSwitchCount;
    log('Face absent — penalty +1 (total: '+state.tabSwitchCount+')');
  }
}
function onFaceReturned() {
  state.isFaceAbsent = false;
  state.faceAbsentPenaltyGiven = false; // reset so next absence gives penalty again
  log('Face returned');
}

// Head: penalty +1 only when head FIRST turns away (not every frame)
function onHeadTurned() {
  state.isHeadTurned = true;
  if (!state.headTurnPenaltyGiven) {
    state.tabSwitchCount++;
    state.headTurnPenaltyGiven = true;
    document.getElementById('tabSwitches').textContent = state.tabSwitchCount;
    log('Head turned away — penalty +1 (total: '+state.tabSwitchCount+')');
  }
}
function onHeadReturned() {
  state.isHeadTurned = false;
  state.headTurnPenaltyGiven = false; // reset so next turn gives penalty again
  log('Head returned to center');
}

// ── CAMERA ─────────────────────────────────────────────────
async function enableCamera() {
  if (!navigator.mediaDevices) { alert('Camera not supported.'); return; }
  if (!confirm('Enable camera? Processing is local only.')) return;
  try {
    state.stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
    const videoEl = document.createElement('video');
    videoEl.autoplay=true; videoEl.playsInline=true; videoEl.muted=true;
    videoEl.srcObject = state.stream; state.videoEl = videoEl;
    const preview = document.getElementById('cameraPreview');
    preview.innerHTML=''; preview.appendChild(videoEl);
    await new Promise((res,rej)=>{ videoEl.onloadedmetadata=()=>{ videoEl.play().then(res).catch(rej); }; setTimeout(()=>rej(new Error('timeout')),5000); });
    document.getElementById('enableCam').disabled  = true;
    document.getElementById('disableCam').disabled = false;
    log('Camera enabled — face detection ready');
    alert('Camera enabled. TensorFlow.js libraries needed for full detection.');
  } catch(e) {
    let msg = e.name==='NotAllowedError' ? 'Camera permission denied.' : e.name==='NotFoundError' ? 'No camera found.' : 'Camera error: '+e.message;
    alert(msg); log(msg);
  }
}

function disableCamera() {
  if (state.stream) { state.stream.getTracks().forEach(t=>t.stop()); state.stream=null; }
  if (state.detectionInterval) { clearInterval(state.detectionInterval); state.detectionInterval=null; }
  if (state.videoEl) { state.videoEl.pause(); state.videoEl.srcObject=null; state.videoEl=null; }
  const preview = document.getElementById('cameraPreview');
  preview.innerHTML='<div class="cam-status">Camera is off<br/><span style="font-size:10px">Enable for face & head detection</span></div>';
  document.getElementById('enableCam').disabled  = false;
  document.getElementById('disableCam').disabled = true;
  state.isFaceAbsent=false; state.isHeadTurned=false;
  state.faceAbsentPenaltyGiven=false; state.headTurnPenaltyGiven=false;
  state.tfModel=null; log('Camera disabled');
}

// ── EXPORT ─────────────────────────────────────────────────
function exportSession() {
  const blob = new Blob([JSON.stringify({startedAt:new Date().toISOString(),segments:state.segments},null,2)],{type:'application/json'});
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a'); a.href=url; a.download='focus-session.json'; a.click();
  URL.revokeObjectURL(url);
}

// ── PROGRESS CHART ─────────────────────────────────────────
async function loadProgress(range) {
  // Update active button
  document.querySelectorAll('.prog-range-btn').forEach(b=>b.classList.remove('active'));
  const btn = document.querySelector('.prog-range-btn[onclick="loadProgress(\''+range+'\')"]');
  if (btn) btn.classList.add('active');

  if (!state.userId) return;
  try {
    const res  = await fetch('/api/focus/series?studentId='+state.userId+'&range='+range);
    const data = await res.json();
    const series  = data.series  || [];
    const summary = data.summary || {};

    const avg   = summary.weighted_score || 0;
    const secs  = summary.total_seconds  || 0;
    const segs  = summary.segment_count  || 0;
    const h     = Math.floor(secs/3600), m = Math.floor((secs%3600)/60);
    const timeStr = h>0 ? h+'h '+m+'m' : (m>0 ? m+'m' : '--');

    document.getElementById('pAvgScore').textContent  = avg  ? avg+'/100' : '--';
    document.getElementById('pTotalTime').textContent = timeStr;
    document.getElementById('pSegments').textContent  = segs  || '--';
    document.getElementById('pSessions').textContent  = series.length || '--';

    if (!series.length || !secs) {
      document.getElementById('noProgressMsg').style.display = 'block';
      document.getElementById('progressChart').style.display = 'none';
      if (progressChart) { progressChart.destroy(); progressChart=null; }
      return;
    }

    document.getElementById('noProgressMsg').style.display = 'none';
    document.getElementById('progressChart').style.display = 'block';

    const labels = series.map(d => { if(!d.day) return ''; const dt=new Date(d.day); return dt.toLocaleDateString('en-IN',{month:'short',day:'numeric'}); });
    const scores = series.map(d => Number(d.weighted_score)||0);
    const times  = series.map(d => Math.round((Number(d.total_seconds)||0)/60));

    const barColors    = scores.map(s => s>=80?'rgba(52,211,153,0.8)':s>=50?'rgba(251,191,36,0.8)':'rgba(248,113,113,0.8)');
    const borderColors = scores.map(s => s>=80?'#34d399':s>=50?'#fbbf24':'#f87171');

    const ctx = document.getElementById('progressChart').getContext('2d');
    if (progressChart) progressChart.destroy();
    progressChart = new Chart(ctx, {
      data:{
        labels,
        datasets:[
          { type:'bar',   label:'Focus Score (/100)', data:scores, backgroundColor:barColors, borderColor:borderColors, borderWidth:2, borderRadius:6, yAxisID:'y' },
          { type:'line',  label:'Study Time (min)',    data:times, borderColor:'#818cf8', backgroundColor:'rgba(129,140,248,0.15)', borderWidth:2, pointRadius:4, tension:0.3, fill:true, yAxisID:'y1' }
        ]
      },
      options:{
        responsive:true,
        interaction:{mode:'index',intersect:false},
        plugins:{ legend:{labels:{color:'#a5b4fc',font:{size:11}}}, tooltip:{callbacks:{afterLabel:(c)=>{ if(c.datasetIndex===0){ const s=c.raw; return s>=80?'🟢 Excellent!':s>=50?'🟡 Good':'🔴 Needs Improvement'; }}}} },
        scales:{
          y: {type:'linear',position:'left', min:0,max:100, grid:{color:'rgba(255,255,255,0.05)'}, ticks:{color:'#a5b4fc',callback:v=>v+'/100'}, title:{display:true,text:'Focus Score',color:'#a5b4fc'}},
          y1:{type:'linear',position:'right',min:0,        grid:{drawOnChartArea:false},          ticks:{color:'#818cf8',callback:v=>v+'m'},     title:{display:true,text:'Study Time (min)',color:'#818cf8'}},
          x: {grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#a5b4fc'}}
        }
      }
    });
  } catch { /* silently fail */ }
}

// ── ACTIVITY DETECTION (Tab switch penalty) ───────────────
// Tab switch: penalty +1 only when window FIRST becomes hidden
let tabHiddenPenaltyGiven = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (!tabHiddenPenaltyGiven) {
      state.tabSwitchCount++;
      tabHiddenPenaltyGiven = true;
      document.getElementById('tabSwitches').textContent = state.tabSwitchCount;
      log('Tab hidden — penalty +1 (total: '+state.tabSwitchCount+')');
    }
  } else {
    tabHiddenPenaltyGiven = false; // reset so next hide gives penalty again
    log('Tab visible again');
  }
});

let blurPenaltyGiven = false;
window.addEventListener('blur', () => {
  if (!blurPenaltyGiven) {
    state.tabSwitchCount++;
    blurPenaltyGiven = true;
    document.getElementById('tabSwitches').textContent = state.tabSwitchCount;
    log('Window lost focus — penalty +1');
  }
});
window.addEventListener('focus', () => { blurPenaltyGiven = false; state.lastActivity = Date.now(); });
['mousemove','keydown','mousedown','touchstart'].forEach(ev => window.addEventListener(ev,()=>{ state.lastActivity=Date.now(); }));

// score-pill style (injected for result items)
const style = document.createElement('style');
style.textContent = '.score-pill{display:inline-block;padding:2px 9px;border-radius:20px;font-size:12px;font-weight:700;}.score-pill.high{background:rgba(52,211,153,0.15);color:#34d399;border:1px solid rgba(52,211,153,0.3);}.score-pill.medium{background:rgba(251,191,36,0.15);color:#fbbf24;border:1px solid rgba(251,191,36,0.3);}.score-pill.low{background:rgba(248,113,113,0.15);color:#f87171;border:1px solid rgba(248,113,113,0.3);}';
document.head.appendChild(style);

updateUI();
