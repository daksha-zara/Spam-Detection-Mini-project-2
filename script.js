(function(){
  const form = document.getElementById('loginForm');
  const email = document.getElementById('email');
  const password = document.getElementById('password');
  const remember = document.getElementById('remember');
  const emailError = document.getElementById('emailError');
  const passwordError = document.getElementById('passwordError');
  const submitBtn = document.getElementById('submitBtn');
  const togglePassword = document.getElementById('togglePassword');

  // Load remembered email
  try {
    const saved = localStorage.getItem('demo_login_email');
    if (saved) {
      email.value = saved;
      remember.checked = true;
    }
  } catch (_) {}

  // Show/hide password toggle
  togglePassword.addEventListener('click', () => {
    const isHidden = password.type === 'password';
    password.type = isHidden ? 'text' : 'password';
    togglePassword.textContent = isHidden ? 'Hide' : 'Show';
    togglePassword.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    password.focus();
  });

  // Basic validators
  function validateEmail() {
    const value = email.value.trim();
    if (!value) {
      emailError.textContent = 'Email is required';
      return false;
    }
    // simple email pattern
    const ok = /.+@.+\..+/.test(value);
    emailError.textContent = ok ? '' : 'Enter a valid email';
    return ok;
  }

  function validatePassword() {
    const value = password.value;
    if (!value) {
      passwordError.textContent = 'Password is required';
      return false;
    }
    if (value.length < 6) {
      passwordError.textContent = 'Must be at least 6 characters';
      return false;
    }
    passwordError.textContent = '';
    return true;
  }

  email.addEventListener('input', validateEmail);
  password.addEventListener('input', validatePassword);

  function setLoading(loading){
    submitBtn.disabled = loading;
    submitBtn.querySelector('span').textContent = loading ? 'Signing in…' : 'Sign in';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ok = validateEmail() & validatePassword(); // bitwise intentionally evaluates both
    if (!ok) return;

    setLoading(true);

    // Simulate network call
    await new Promise(res => setTimeout(res, 900));

    // Remember email if requested
    try {
      if (remember.checked) {
        localStorage.setItem('demo_login_email', email.value.trim());
      } else {
        localStorage.removeItem('demo_login_email');
      }
    } catch (_) {}

    // Demo: success flow -> mark as logged in and go to upload page
    try { localStorage.setItem('demo_logged_in', '1'); } catch(_) {}
    window.location.href = 'upload.html';
  });
})();
