// ── MOTIVATION QUOTES ─────────────────────────────────────
const QUOTES = [
  { q: "The secret of getting ahead is getting started.", a: "— Mark Twain" },
  { q: "Don't watch the clock; do what it does. Keep going.", a: "— Sam Levenson" },
  { q: "Success is the sum of small efforts, repeated day in and day out.", a: "— Robert Collier" },
  { q: "The expert in anything was once a beginner.", a: "— Helen Hayes" },
  { q: "An investment in knowledge pays the best interest.", a: "— Benjamin Franklin" },
  { q: "Education is the most powerful weapon you can use to change the world.", a: "— Nelson Mandela" },
  { q: "The more that you read, the more things you will know.", a: "— Dr. Seuss" },
  { q: "Push yourself, because no one else is going to do it for you.", a: "— Anonymous" },
  { q: "Dream it. Wish it. Do it.", a: "— Anonymous" },
  { q: "Wake up with determination. Go to bed with satisfaction.", a: "— Anonymous" },
  { q: "Great things never come from comfort zones.", a: "— Anonymous" },
  { q: "Little progress each day adds up to big results.", a: "— Satya Nani" },
  { q: "Study hard, for the well is deep and our brains are shallow.", a: "— Richard Baxter" },
  { q: "The beautiful thing about learning is that no one can take it away from you.", a: "— B.B. King" },
  { q: "You don't have to be great to start, but you have to start to be great.", a: "— Zig Ziglar" },
];
let quoteIdx = Math.floor(Math.random() * QUOTES.length);
function showQuote() {
  const q = QUOTES[quoteIdx];
  document.getElementById('motivationQuote').textContent = '"' + q.q + '"';
  document.getElementById('motivationAuthor').textContent = q.a;
}
function nextQuote() {
  quoteIdx = (quoteIdx + 1) % QUOTES.length;
  showQuote();
}
showQuote();
setInterval(nextQuote, 15000); // auto rotate every 15s

// ── AUTH ───────────────────────────────────────────────────
let currentUserId = null;
async function initUser() {
  try {
    const res = await fetch('/api/dashboard/user');
    if (res.ok) {
      const d = await res.json();
      currentUserId = d.userId;
      document.getElementById('welcomeMsg').textContent = '👋 Welcome, ' + (d.userName || 'Student') + '!';
    }
  } catch {}
}
async function logout() {
  await fetch('/logout', { method: 'POST' });
  window.location.href = '/login';
}

// ── COURSES ────────────────────────────────────────────────
async function loadCourses() {
  const grid = document.getElementById('courseGrid');
  try {
    const res = await fetch('/api/courses');
    const courses = await res.json();
    if (!courses.length) { grid.innerHTML = '<p class="loading">No courses available yet.</p>'; return; }
    grid.innerHTML = courses.map(c => `
      <div class="course-card" onclick="openCourse(${c.id})">
        <span class="domain-tag">${c.domain_name||'General'}</span>
        <h3>${c.course_name}</h3>
        <p>${(c.about_course||'').substring(0,100)}${c.about_course&&c.about_course.length>100?'...':''}</p>
        <div class="course-author">
          <img class="author-avatar" src="${c.author_image||''}" onerror="this.style.display='none'"/>
          <span style="font-size:13px;color:#6b7280">${c.author_name||''}</span>
        </div>
      </div>`).join('');
  } catch { grid.innerHTML = '<p class="loading">Failed to load courses.</p>'; }
}

async function openCourse(id) {
  try {
    const res = await fetch('/api/course/'+id);
    const course = await res.json();
    const weeksHtml = (course.weeks||[]).map((w,i) => `
      <div style="border:1px solid #e5e7eb;border-radius:10px;padding:16px;margin-bottom:12px">
        <h4 style="margin-bottom:10px;color:#374151">📅 Week ${i+1}: ${w.week_title||''}</h4>
        ${w.week_video ? `<video controls style="width:100%;border-radius:8px;margin-bottom:10px" src="${w.week_video}">Your browser does not support video.</video>` : ''}
        ${(w.questions||[]).length ? `
          <details>
            <summary style="cursor:pointer;font-weight:700;color:#4f46e5;padding:8px 0">
              📝 Quiz — ${w.questions.length} Questions
            </summary>
            <div style="margin-top:12px" id="quizBlock-${w.id}">
              ${w.questions.map((q,qi) => `
                <div style="margin-bottom:14px;padding:12px;background:#f9fafb;border-radius:8px" id="qItem-${w.id}-${qi}">
                  <p style="font-weight:600;margin-bottom:8px;color:#111827">${qi+1}. ${q.question_text}</p>
                  ${['option_a','option_b','option_c','option_d'].filter(o=>q[o]).map(o=>`
                    <label style="display:block;padding:8px 12px;margin:4px 0;border:1.5px solid #e5e7eb;border-radius:8px;cursor:pointer;transition:all .15s" class="opt-label">
                      <input type="radio" name="q${w.id}-${qi}" value="${q[o]}" onchange="markOption(this,'${q.correct_answer}','${w.id}','${qi}')"/> ${q[o]}
                    </label>`).join('')}
                  <div id="ans-${w.id}-${qi}" style="font-size:13px;margin-top:6px;font-weight:600;min-height:18px"></div>
                </div>`).join('')}
              <div style="display:flex;align-items:center;gap:12px;margin-top:14px;padding-top:12px;border-top:1px solid #e5e7eb">
                <button onclick="submitQuiz(${course.id},${w.id},${w.questions.length},'quizBlock-${w.id}')"
                  style="padding:10px 20px;background:#4f46e5;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;font-size:14px">
                  ✅ Submit Quiz
                </button>
                <div id="quizScore-${w.id}" style="font-size:14px;font-weight:700;color:#4f46e5"></div>
              </div>
            </div>
          </details>` : ''}
      </div>`).join('');

    document.getElementById('modalContent').innerHTML = `
      <span class="domain-tag">${course.domain_name||'General'}</span>
      <h2 style="font-size:22px;margin:10px 0 6px">${course.course_name}</h2>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:16px">
        <img src="${course.author_image||''}" onerror="this.style.display='none'" style="width:32px;height:32px;border-radius:50%;object-fit:cover"/>
        <span style="color:#6b7280;font-size:14px">${course.author_name||''}</span>
      </div>
      <p style="color:#6b7280;margin-bottom:20px;line-height:1.6">${course.about_course||''}</p>
      ${weeksHtml||'<p style="color:#9ca3af">No weeks added yet.</p>'}`;
    document.getElementById('courseModal').style.display = 'flex';
  } catch { alert('Failed to load course details.'); }
}

// ── QUIZ LOGIC ─────────────────────────────────────────────
const quizAnswers = {}; // stores selected answers per question

function markOption(radio, correct, weekId, qi) {
  // Store answer
  if (!quizAnswers[weekId]) quizAnswers[weekId] = {};
  quizAnswers[weekId][qi] = { selected: radio.value, correct };

  // Style all options in this question
  const labels = radio.closest('div').querySelectorAll('.opt-label');
  labels.forEach(l => {
    l.style.background = '';
    l.style.borderColor = '#e5e7eb';
    l.style.color = '';
  });
  radio.closest('label').style.background = '#ede9fe';
  radio.closest('label').style.borderColor = '#4f46e5';
}

function submitQuiz(courseId, weekId, totalQ, blockId) {
  const answers = quizAnswers[weekId] || {};
  let correct = 0, answered = 0;

  // Check each answer and show result
  for (let qi = 0; qi < totalQ; qi++) {
    const ans = answers[qi];
    const el  = document.getElementById('ans-'+weekId+'-'+qi);
    const item = document.getElementById('qItem-'+weekId+'-'+qi);
    if (!el) continue;
    if (ans) {
      answered++;
      if (ans.selected === ans.correct) {
        correct++;
        el.textContent = '✅ Correct!'; el.style.color = '#059669';
        if (item) item.style.borderLeft = '3px solid #10b981';
      } else {
        el.textContent = '❌ Wrong! Correct: ' + ans.correct; el.style.color = '#ef4444';
        if (item) item.style.borderLeft = '3px solid #ef4444';
      }
    } else {
      el.textContent = '⚠️ Not answered — Correct: ' + (answers[qi]?.correct || '?');
      el.style.color = '#f59e0b';
    }
  }

  const pct = Math.round((correct/totalQ)*100);
  const emoji = pct>=80?'🏆':pct>=50?'👍':'💪';
  const msg   = pct>=80?'Excellent work!':pct>=50?'Good job! Keep practising.':'Keep studying — you can do it!';

  const scoreEl = document.getElementById('quizScore-'+weekId);
  if (scoreEl) {
    scoreEl.innerHTML = `${emoji} You scored <strong>${correct}/${totalQ}</strong> (${pct}%) — ${msg}`;
    scoreEl.style.color = pct>=80?'#059669':pct>=50?'#d97706':'#ef4444';
  }

  // Save to DB
  if (currentUserId) {
    fetch('/api/quiz/save', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ studentId:currentUserId, courseId, weekId, score:correct, total:totalQ })
    }).catch(()=>{});
  }
}

function closeModal() { document.getElementById('courseModal').style.display='none'; }
document.getElementById('courseModal').addEventListener('click', e => { if(e.target===document.getElementById('courseModal')) closeModal(); });

// ── PROGRESS POPUP ─────────────────────────────────────────
let focusChartInst=null, quizChartInst=null, weeklyChartInst=null;

function openProgress() {
  document.getElementById('progressPopup').style.display = 'flex';
  switchTab('focus');
}
function closeProgress() { document.getElementById('progressPopup').style.display='none'; }
document.getElementById('progressPopup').addEventListener('click', e => { if(e.target===document.getElementById('progressPopup')) closeProgress(); });

function switchTab(tab) {
  ['focus','quiz','weekly'].forEach(t => {
    document.getElementById('tab-'+t).style.display = t===tab?'block':'none';
  });
  document.querySelectorAll('.prog-tab').forEach((b,i) => {
    b.classList.toggle('active', ['focus','quiz','weekly'][i]===tab);
  });
  if (tab==='focus')   loadFocus('today');
  if (tab==='quiz')    loadQuizScores();
  if (tab==='weekly')  loadWeekly();
}

// FOCUS TAB
async function loadFocus(range) {
  document.querySelectorAll('#tab-focus .range-btn').forEach(b=>b.classList.remove('active'));
  const btn=document.querySelector(`#tab-focus .range-btn[onclick="loadFocus('${range}')"]`);
  if(btn) btn.classList.add('active');
  if (!currentUserId) return;
  try {
    const res  = await fetch('/api/focus/series?studentId='+currentUserId+'&range='+range);
    const data = await res.json();
    const series=data.series||[], summary=data.summary||{};
    const avg=summary.weighted_score||0, secs=summary.total_seconds||0, segs=summary.segment_count||0;
    const h=Math.floor(secs/3600), m=Math.floor((secs%3600)/60);
    document.getElementById('fAvgScore').textContent  = avg  ? avg+'/100'  : '--';
    document.getElementById('fTotalTime').textContent = secs ? (h>0?h+'h '+m+'m':m+'m') : '--';
    document.getElementById('fSegments').textContent  = segs || '--';
    document.getElementById('fSessions').textContent  = series.length || '--';
    if (!series.length||!secs) {
      document.getElementById('focusNoData').style.display='block';
      document.getElementById('focusChart').style.display='none';
      if(focusChartInst){focusChartInst.destroy();focusChartInst=null;} return;
    }
    document.getElementById('focusNoData').style.display='none';
    document.getElementById('focusChart').style.display='block';
    const labels=series.map(d=>{ const dt=new Date(d.day); return dt.toLocaleDateString('en-IN',{month:'short',day:'numeric'}); });
    const scores=series.map(d=>Number(d.weighted_score)||0);
    const times =series.map(d=>Math.round((Number(d.total_seconds)||0)/60));
    const bColors=scores.map(s=>s>=80?'rgba(52,211,153,0.8)':s>=50?'rgba(251,191,36,0.8)':'rgba(248,113,113,0.8)');
    const ctx=document.getElementById('focusChart').getContext('2d');
    if(focusChartInst) focusChartInst.destroy();
    focusChartInst=new Chart(ctx,{
      data:{labels,datasets:[
        {type:'bar',label:'Focus Score',data:scores,backgroundColor:bColors,borderRadius:6,yAxisID:'y'},
        {type:'line',label:'Study Time (min)',data:times,borderColor:'#818cf8',backgroundColor:'rgba(129,140,248,0.15)',borderWidth:2,pointRadius:4,tension:0.3,fill:true,yAxisID:'y1'}
      ]},
      options:{responsive:true,interaction:{mode:'index',intersect:false},
        plugins:{legend:{labels:{color:'#a5b4fc',font:{size:11}}},
          tooltip:{callbacks:{afterLabel:(c)=>{if(c.datasetIndex===0){const s=c.raw;return s>=80?'🟢 Excellent':s>=50?'🟡 Good':'🔴 Needs Work';}}}}},
        scales:{
          y:{type:'linear',position:'left',min:0,max:100,grid:{color:'rgba(255,255,255,0.05)'},ticks:{color:'#a5b4fc',callback:v=>v+'/100'}},
          y1:{type:'linear',position:'right',min:0,grid:{drawOnChartArea:false},ticks:{color:'#818cf8',callback:v=>v+'m'}},
          x:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#a5b4fc'}}
        }}
    });
  } catch {}
}

// QUIZ TAB
async function loadQuizScores() {
  if (!currentUserId) return;
  try {
    const res  = await fetch('/api/quiz/scores?studentId='+currentUserId);
    const data = await res.json();
    const scores=data.scores||[];
    if (!scores.length) {
      document.getElementById('quizChartNoData').style.display='block';
      document.getElementById('quizChart').style.display='none';
      document.getElementById('quizTableNoData').style.display='block';
      document.getElementById('quizTable').style.display='none';
      ['qTotal','qAvg','qBest','qImprove'].forEach(id=>document.getElementById(id).textContent='--');
      return;
    }
    // Stats
    const pcts = scores.map(s=>Number(s.percentage)||0);
    const avg  = Math.round(pcts.reduce((a,b)=>a+b,0)/pcts.length);
    const best = Math.max(...pcts);
    let trend  = '--';
    if (pcts.length>=2) {
      const recent=pcts.slice(0,3).reduce((a,b)=>a+b,0)/Math.min(3,pcts.length);
      const older =pcts.slice(-3).reduce((a,b)=>a+b,0)/Math.min(3,pcts.length);
      trend = recent>older ? '📈 Improving' : recent<older ? '📉 Declining' : '➡️ Stable';
    }
    document.getElementById('qTotal').textContent   = scores.length;
    document.getElementById('qAvg').textContent     = avg+'%';
    document.getElementById('qBest').textContent    = best+'%';
    document.getElementById('qImprove').textContent = trend;

    // Chart
    const last15 = scores.slice(0,15).reverse();
    const labels  = last15.map((_,i)=>'Quiz '+(i+1));
    const vals    = last15.map(s=>Number(s.percentage)||0);
    const bColors = vals.map(v=>v>=80?'rgba(52,211,153,0.8)':v>=50?'rgba(251,191,36,0.8)':'rgba(248,113,113,0.8)');
    document.getElementById('quizChartNoData').style.display='none';
    document.getElementById('quizChart').style.display='block';
    const ctx=document.getElementById('quizChart').getContext('2d');
    if(quizChartInst) quizChartInst.destroy();
    quizChartInst=new Chart(ctx,{
      type:'bar',
      data:{labels,datasets:[{label:'Score %',data:vals,backgroundColor:bColors,borderRadius:6}]},
      options:{responsive:true,plugins:{legend:{display:false}},
        scales:{y:{min:0,max:100,grid:{color:'rgba(255,255,255,0.05)'},ticks:{color:'#a5b4fc',callback:v=>v+'%'}},
          x:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#a5b4fc'}}}}
    });

    // Table
    document.getElementById('quizTableNoData').style.display='none';
    document.getElementById('quizTable').style.display='table';
    document.getElementById('quizTableBody').innerHTML = scores.slice(0,15).map(s=>{
      const pct=Number(s.percentage)||0;
      const cls=pct>=80?'pct-high':pct>=50?'pct-medium':'pct-low';
      const date=s.attempted_at ? new Date(s.attempted_at).toLocaleDateString('en-IN',{day:'numeric',month:'short'}) : '-';
      return `<tr>
        <td>${s.course_name}</td>
        <td>Week ${(s.week_index||0)+1}: ${s.week_title||''}</td>
        <td>${s.score}/${s.total}</td>
        <td><span class="pct-pill ${cls}">${pct}%</span></td>
        <td>${date}</td>
      </tr>`;
    }).join('');
  } catch {}
}

// WEEKLY TAB
async function loadWeekly() {
  if (!currentUserId) return;
  try {
    const res  = await fetch('/api/quiz/scores?studentId='+currentUserId);
    const data = await res.json();
    const weekly=data.weekly||[];
    if (!weekly.length) {
      document.getElementById('weeklyNoData').style.display='block';
      document.getElementById('weeklyChart').style.display='none';
      document.getElementById('tipsBox').style.display='none';
      ['wWeeks','wBestWeek','wConsistency'].forEach(id=>document.getElementById(id).textContent='--');
      return;
    }
    const avgs=weekly.map(w=>Number(w.avg_pct)||0);
    const best=Math.max(...avgs);
    const consistency=avgs.filter(a=>a>=50).length+'/'+avgs.length+' weeks ≥50%';
    document.getElementById('wWeeks').textContent      = weekly.length;
    document.getElementById('wBestWeek').textContent   = best+'%';
    document.getElementById('wConsistency').textContent = consistency;

    // Weekly chart
    const reversed = [...weekly].reverse();
    const labels   = reversed.map(w=>{ const dt=new Date(w.week_start); return dt.toLocaleDateString('en-IN',{month:'short',day:'numeric'}); });
    const vals     = reversed.map(w=>Number(w.avg_pct)||0);
    const bColors  = vals.map(v=>v>=80?'rgba(52,211,153,0.8)':v>=50?'rgba(251,191,36,0.8)':'rgba(248,113,113,0.8)');
    document.getElementById('weeklyNoData').style.display='none';
    document.getElementById('weeklyChart').style.display='block';
    const ctx=document.getElementById('weeklyChart').getContext('2d');
    if(weeklyChartInst) weeklyChartInst.destroy();
    weeklyChartInst=new Chart(ctx,{
      type:'bar',
      data:{labels,datasets:[
        {label:'Avg Quiz Score %',data:vals,backgroundColor:bColors,borderRadius:6},
        {type:'line',label:'Trend',data:vals,borderColor:'#818cf8',borderWidth:2,pointRadius:3,tension:0.4,fill:false}
      ]},
      options:{responsive:true,interaction:{mode:'index',intersect:false},
        plugins:{legend:{labels:{color:'#a5b4fc',font:{size:11}}}},
        scales:{y:{min:0,max:100,grid:{color:'rgba(255,255,255,0.05)'},ticks:{color:'#a5b4fc',callback:v=>v+'%'}},
          x:{grid:{color:'rgba(255,255,255,0.04)'},ticks:{color:'#a5b4fc'}}}}
    });

    // Tips
    const overallAvg=Math.round(avgs.reduce((a,b)=>a+b,0)/avgs.length);
    const tips=[];
    if(overallAvg<50)  tips.push('🔴 Your average is below 50%. Review the course material before attempting quizzes.');
    if(overallAvg>=50&&overallAvg<70) tips.push('🟡 You\'re making progress! Focus on weak topics and re-attempt quizzes.');
    if(overallAvg>=70) tips.push('🟢 Great performance! Keep maintaining consistency every week.');
    if(weekly.length<3) tips.push('📅 Try to complete at least one quiz per week to build a strong habit.');
    const recentAvg=Number(weekly[0]?.avg_pct)||0;
    if(recentAvg<overallAvg) tips.push('📉 Your recent scores are lower than your average. Spend more time studying this week.');
    if(recentAvg>overallAvg) tips.push('📈 Your recent performance is improving! Great momentum — keep it up!');
    tips.push('💡 Tip: Use Focus Mode while studying to maximise concentration and track your productivity.');
    tips.push('🎯 Aim for at least 80% in each quiz. Review wrong answers carefully.');
    document.getElementById('tipsBox').style.display='block';
    document.getElementById('tipsList').innerHTML=tips.map(t=>`
      <div style="padding:10px 14px;margin:6px 0;background:rgba(255,255,255,0.04);border-radius:8px;font-size:13px;color:#e9f2fb;line-height:1.5">${t}</div>`).join('');
  } catch {}
}

// ── INIT ───────────────────────────────────────────────────
initUser().then(() => { loadCourses(); });
