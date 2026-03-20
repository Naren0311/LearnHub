let createdCourseId = null;
let weeksData = [];

function showStatus(msg, type = '') {
  const el = document.getElementById('statusMsg');
  el.textContent = msg;
  el.className = 'status-msg ' + type;
}

async function createCourse() {
  const courseName = document.getElementById('courseName').value.trim();
  const authorName = document.getElementById('authorName').value.trim();
  const authorImage = document.getElementById('authorImage').value.trim();
  const domainName = document.getElementById('domainName').value.trim();
  const aboutCourse = document.getElementById('aboutCourse').value.trim();
  const weeksCount = parseInt(document.getElementById('weeksCount').value) || 1;

  if (!courseName || !authorName || !domainName || !aboutCourse) {
    showStatus('Please fill all required fields.', 'error'); return;
  }

  const btn = document.getElementById('createCourseBtn');
  btn.disabled = true; btn.textContent = 'Creating…';

  try {
    const res = await fetch('/createCourse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseName, authorName, authorImage, domainName, aboutCourse })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed');
    createdCourseId = data.courseId;
    buildWeeksUI(weeksCount);
    document.getElementById('step1').style.display = 'none';
    document.getElementById('step2').style.display = 'block';
    document.getElementById('step1Ind').classList.remove('active');
    document.getElementById('step2Ind').classList.add('active');
    showStatus('Course created! Now add weeks and questions.', 'success');
  } catch (err) {
    showStatus(err.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Create Course & Proceed →';
  }
}

function buildWeeksUI(count) {
  weeksData = Array.from({ length: count }, (_, i) => ({
    weekTitle: '', weekVideo: '',
    questions: [{ questionText: '', optionA: '', optionB: '', optionC: '', optionD: '', correctAnswer: '' }]
  }));
  renderWeeks();
}

function renderWeeks() {
  const container = document.getElementById('weeksContainer');
  container.innerHTML = weeksData.map((w, wi) => `
    <div class="week-block">
      <h4>Week ${wi + 1}</h4>
      <div class="form-group">
        <label>Week Title</label>
        <input type="text" class="form-input" value="${w.weekTitle}" oninput="weeksData[${wi}].weekTitle=this.value" placeholder="e.g. Intro to Variables"/>
      </div>
      <div class="form-group">
        <label>Video Path / URL</label>
        <input type="text" class="form-input" value="${w.weekVideo}" oninput="weeksData[${wi}].weekVideo=this.value" placeholder="/videos/week1.mp4"/>
      </div>
      <div style="font-weight:600;margin:12px 0 8px;color:#374151">Quiz Questions</div>
      ${w.questions.map((q, qi) => `
        <div class="question-block">
          <div class="form-group">
            <label>Question</label>
            <input type="text" class="form-input" value="${q.questionText}" oninput="weeksData[${wi}].questions[${qi}].questionText=this.value" placeholder="Type question here"/>
          </div>
          <div class="options-grid">
            <input type="text" class="form-input" value="${q.optionA}" oninput="weeksData[${wi}].questions[${qi}].optionA=this.value" placeholder="Option A"/>
            <input type="text" class="form-input" value="${q.optionB}" oninput="weeksData[${wi}].questions[${qi}].optionB=this.value" placeholder="Option B"/>
            <input type="text" class="form-input" value="${q.optionC}" oninput="weeksData[${wi}].questions[${qi}].optionC=this.value" placeholder="Option C (optional)"/>
            <input type="text" class="form-input" value="${q.optionD}" oninput="weeksData[${wi}].questions[${qi}].optionD=this.value" placeholder="Option D (optional)"/>
          </div>
          <div class="form-group" style="margin-top:8px">
            <label>Correct Answer</label>
            <input type="text" class="form-input" value="${q.correctAnswer}" oninput="weeksData[${wi}].questions[${qi}].correctAnswer=this.value" placeholder="Enter the correct option text"/>
          </div>
          <div style="display:flex;justify-content:flex-end">
            <button class="btn-sm danger" onclick="removeQuestion(${wi},${qi})">Remove</button>
          </div>
        </div>
      `).join('')}
      <button class="btn-sm" onclick="addQuestion(${wi})">+ Add Question</button>
    </div>
  `).join('');
}

function addQuestion(wi) {
  weeksData[wi].questions.push({ questionText: '', optionA: '', optionB: '', optionC: '', optionD: '', correctAnswer: '' });
  renderWeeks();
}

function removeQuestion(wi, qi) {
  if (weeksData[wi].questions.length === 1) return;
  weeksData[wi].questions.splice(qi, 1);
  renderWeeks();
}

async function submitWeeks() {
  if (!createdCourseId) { showStatus('Course ID missing.', 'error'); return; }
  showStatus('Uploading…');
  try {
    const res = await fetch('/addWeeks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        courseId: createdCourseId,
        weeks: weeksData.map(w => ({
          weekTitle: w.weekTitle,
          weekVideo: w.weekVideo,
          questions: w.questions.filter(q => q.questionText && q.correctAnswer)
        }))
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed');
    showStatus('✅ Weeks and questions saved successfully!', 'success');
    setTimeout(() => { window.location.href = '/admin/dashboard'; }, 1500);
  } catch (err) {
    showStatus('❌ ' + err.message, 'error');
  }
}
