function showStatus(msg, type = '') {
  const el = document.getElementById('statusMsg');
  el.textContent = msg;
  el.className = 'status-msg ' + type;
}

async function loadCourse() {
  try {
    const res = await fetch(`/api/course/${courseId}`);
    const data = await res.json();
    document.getElementById('courseName').value = data.course_name || '';
    document.getElementById('authorName').value = data.author_name || '';
    document.getElementById('domainName').value = data.domain_name || '';
    document.getElementById('aboutCourse').value = data.about_course || '';
  } catch {
    showStatus('Failed to load course.', 'error');
  }
}

async function updateCourse() {
  const payload = {
    courseName: document.getElementById('courseName').value.trim(),
    authorName: document.getElementById('authorName').value.trim(),
    domainName: document.getElementById('domainName').value.trim(),
    aboutCourse: document.getElementById('aboutCourse').value.trim()
  };
  if (!payload.courseName) { showStatus('Course name is required.', 'error'); return; }
  try {
    const res = await fetch(`/api/course/${courseId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok) {
      showStatus('✅ Course updated!', 'success');
      setTimeout(() => { window.location.href = '/admin/dashboard'; }, 1200);
    } else {
      showStatus('❌ ' + (data.error || 'Update failed'), 'error');
    }
  } catch {
    showStatus('❌ Server error.', 'error');
  }
}

loadCourse();
