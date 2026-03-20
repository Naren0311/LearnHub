function selectGender(el) {
  document.querySelectorAll('.gender-option').forEach(o => o.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('genderInput').value = el.getAttribute('data-value');
}

function togglePw(fieldId, btn) {
  const field = document.getElementById(fieldId);
  if (field.type === 'password') { field.type = 'text'; btn.textContent = '🙈'; }
  else { field.type = 'password'; btn.textContent = '👁️'; }
}

document.getElementById('registrationForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;

  if (f.password.value !== f.confirmPassword.value) {
    alert('Passwords do not match!'); return;
  }
  if (!document.getElementById('genderInput').value) {
    alert('Please select a gender!'); return;
  }

  const payload = {
    fullName: f.fullName.value,
    dob: f.dob.value,
    gender: f.gender.value,
    email: f.email.value,
    phone: f.phone.value,
    address: f.address.value,
    password: f.password.value
  };

  try {
    const res = await fetch('/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok) {
      alert('✅ Registration successful! Please login.');
      window.location.href = '/login';
    } else {
      alert('❌ ' + (data.error || 'Registration failed'));
    }
  } catch {
    alert('❌ Could not connect to server.');
  }
});
