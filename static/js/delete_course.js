function showStatus(msg, type = '') {
  const el = document.getElementById('statusMsg');
  el.textContent = msg;
  el.className = 'status-msg ' + type;
}

async function loadCourse() {
  try {
    const res = await fetch(`/api/course/${courseId}`);
    const data = await res.json();
    document.getElementById('courseInfo').textContent =
      `Are you sure you want to delete "${data.course_name}"? This cannot be undone.`;
  } catch {
    document.getElementById('courseInfo').textContent = 'Are you sure you want to delete this course?';
  }
}

async function confirmDelete() {
  try {
    const res = await fetch(`/api/course/${courseId}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) {
      showStatus('✅ Course deleted!', 'success');
      setTimeout(() => { window.location.href = '/admin/dashboard'; }, 1200);
    } else {
      showStatus('❌ ' + (data.error || 'Delete failed'), 'error');
    }
  } catch {
    showStatus('❌ Server error.', 'error');
  }
}

loadCourse();
