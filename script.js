// Element refs
const passwordInput = document.getElementById('password');
const checkBtn = document.getElementById('checkBtn');
const clearBtn = document.getElementById('clearBtn');
const toggleBtn = document.getElementById('toggleBtn');
const resultEl = document.getElementById('result');
const strengthLabel = document.getElementById('strengthLabel');
const scoreDisplay = document.getElementById('scoreDisplay');
const strengthIcon = document.getElementById('strengthIcon');
const suggestionsContainer = document.getElementById('suggestionsContainer');
const suggestionsEl = document.getElementById('suggestions');
const strengthBar = document.getElementById('strengthBar');
const lengthDisplay = document.getElementById('lengthDisplay');

if (lengthDisplay) lengthDisplay.textContent = '0';

// Eye toggle (fixed)
if (toggleBtn) {
  const toggleIcon = toggleBtn.querySelector('i');
  toggleBtn.addEventListener('click', () => {
    if (!passwordInput) return;
    if (passwordInput.type === 'password') {
      passwordInput.type = 'text';
      toggleIcon.classList.remove('fa-eye');
      toggleIcon.classList.add('fa-eye-slash');
    } else {
      passwordInput.type = 'password';
      toggleIcon.classList.remove('fa-eye-slash');
      toggleIcon.classList.add('fa-eye');
    }
  });
}

// Live length counter, hard cap at 20 to match backend rule
if (passwordInput) {
  passwordInput.addEventListener('input', () => {
    if (passwordInput.value.length > 20) {
      passwordInput.value = passwordInput.value.slice(0, 20);
    }
    if (lengthDisplay) lengthDisplay.textContent = passwordInput.value.length;
  });
}

// Clear
if (clearBtn) clearBtn.addEventListener('click', () => {
  if (passwordInput) {
    passwordInput.value = '';
    passwordInput.type = 'password';
  }
  // reset icon to eye
  const toggleIcon = toggleBtn?.querySelector('i');
  if (toggleIcon) {
    toggleIcon.classList.remove('fa-eye-slash');
    toggleIcon.classList.add('fa-eye');
  }
  if (lengthDisplay) lengthDisplay.textContent = '0';
  if (resultEl) resultEl.classList.add('hidden');
  if (suggestionsContainer) suggestionsContainer.classList.add('hidden');
  if (strengthBar) {
    strengthBar.style.width = '0%';
    strengthBar.className = 'strength-bar';
  }
  passwordInput && passwordInput.focus();
});

// Check
if (checkBtn) checkBtn.addEventListener('click', checkPassword);

async function checkPassword() {
  const pw = passwordInput ? passwordInput.value : '';
  if (!pw) { alert('Please enter a password'); return; }

  checkBtn.disabled = true;
  checkBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Checking...';

  try {
    const res = await fetch('/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw })
    });

    if (!res.ok) throw new Error('Server returned ' + res.status);
    const data = await res.json();
    if (data.error) { alert(data.error); return; }

    displayResult(data);
  } catch (err) {
    alert('Error connecting to backend. Make sure server is running.');
    console.error(err);
  } finally {
    checkBtn.disabled = false;
    checkBtn.innerHTML = '<i class="fas fa-check-circle"></i> Check Strength';
  }
}

function displayResult(data) {
  if (!data) return;
  const strength = data.strength || data.category || 'Unknown';

  // Backend score 0..10 -> UI 0..100
  let rawScore = Number.isFinite(data.score) ? Number(data.score) : 0;
  let score = rawScore <= 10 ? Math.round((rawScore / 10) * 100) : Math.max(0, Math.min(100, rawScore));

  // Show result blocks
  resultEl && resultEl.classList.remove('hidden');
  suggestionsContainer && suggestionsContainer.classList.remove('hidden');

  // Labels
  if (strengthLabel) strengthLabel.textContent = strength;
  if (scoreDisplay) scoreDisplay.textContent = `Score: ${score}/100`;

  // Icon
  let icon = '✅';
  if (strength === 'Weak') icon = '❌';
  else if (strength === 'Moderate') icon = '⚠️';
  if (strengthIcon) strengthIcon.textContent = icon;

  // Strength bar state and width
  if (strengthBar) {
    strengthBar.style.width = `${score}%`;
    strengthBar.className = 'strength-bar';
    if (strength === 'Weak') strengthBar.classList.add('weak');
    else if (strength === 'Moderate') strengthBar.classList.add('moderate');
    else strengthBar.classList.add('strong');
  }

  // Suggestions (dedupe)
  const rawList = Array.isArray(data.suggestions)
    ? data.suggestions
    : (data.suggestions ? [data.suggestions] : []);
  const list = [...new Set(rawList)];
  suggestionsEl.innerHTML = '';
  for (const s of list) {
    const li = document.createElement('li');
    li.textContent = s;
    suggestionsEl.appendChild(li);
  }
}