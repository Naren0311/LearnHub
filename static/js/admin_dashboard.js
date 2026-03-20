async function loadCourses() {
  const wrapper = document.getElementById('courseTable');
  try {
    const res = await fetch('/api/courses');
    const courses = await res.json();
    if (!courses.length) {
      wrapper.innerHTML = '<p style="padding:20px;color:#9ca3af">No courses yet. Add one!</p>';
      return;
    }
    wrapper.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>#</th><th>Course Name</th><th>Domain</th><th>Author</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${courses.map(c => `
            <tr>
              <td>${c.id}</td>
              <td><strong>${c.course_name}</strong></td>
              <td><span style="background:#ede9fe;color:#4f46e5;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:700">${c.domain_name || '-'}</span></td>
              <td>${c.author_name || '-'}</td>
              <td>
                <div class="action-btns">
                  <a href="/admin/update-course/${c.id}" class="btn-edit">✏️ Edit</a>
                  <a href="/admin/delete-course/${c.id}" class="btn-del">🗑️ Delete</a>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch {
    wrapper.innerHTML = '<p style="padding:20px;color:#ef4444">Failed to load courses.</p>';
  }
}

loadCourses();
