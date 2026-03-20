let isAdmin = false;

function setMode(adminMode) {
  isAdmin = adminMode;
  const emailInput = document.getElementById('emailInput');
  const signupLink = document.getElementById('signupLink');
  const userBtn = document.getElementById('userBtn');
  const adminBtn = document.getElementById('adminBtn');
  const emailLabel = document.getElementById('emailLabel');

  document.getElementById('profileIcon').className = 'profile-icon';
  document.getElementById('profileIcon').textContent = '👤';

  if (isAdmin) {
    adminBtn.classList.add('active'); userBtn.classList.remove('active');
    emailInput.type = 'text'; emailInput.placeholder = 'Admin Username';
    emailLabel.textContent = 'Username';
    if (signupLink) signupLink.style.display = 'none';
  } else {
    userBtn.classList.add('active'); adminBtn.classList.remove('active');
    emailInput.type = 'email'; emailInput.placeholder = 'Enter your email';
    emailLabel.textContent = 'Email';
    if (signupLink) signupLink.style.display = 'block';
  }
}

function showPw() {
  const p = document.getElementById('password');
  p.type = 'text';
}
function hidePw() {
  const p = document.getElementById('password');
  p.type = 'password';
}

async function doLogin() {
  const email = document.getElementById('emailInput').value.trim();
  const password = document.getElementById('password').value.trim();
  const icon = document.getElementById('profileIcon');

  if (!email || !password) {
    icon.textContent = '😡'; icon.classList.add('error');
    alert('Please enter your credentials!'); return;
  }

  if (isAdmin) {
    if (email === 'admin' && password === '123@') {
      icon.textContent = '😄'; icon.classList.add('success');
      setTimeout(() => { window.location.href = '/admin/dashboard'; }, 600);
    } else {
      icon.textContent = '😡'; icon.classList.add('error');
      alert('Incorrect admin credentials!');
    }
    return;
  }

  try {
    const res = await fetch('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (res.ok) {
      icon.textContent = '😄'; icon.classList.add('success');
      setTimeout(() => { window.location.href = '/courses'; }, 600);
    } else {
      icon.textContent = '😡'; icon.classList.add('error');
      alert(data.error || 'Invalid email or password!');
    }
  } catch {
    icon.textContent = '😡'; icon.classList.add('error');
    alert('Could not connect to server.');
  }
}

// Allow Enter key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') doLogin();
});
