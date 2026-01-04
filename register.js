(function(){
  const form = document.getElementById('registerForm');
  const fullName = document.getElementById('fullName');
  const email = document.getElementById('regEmail');
  const password = document.getElementById('regPassword');
  const confirm = document.getElementById('confirmPassword');
  const terms = document.getElementById('terms');

  const nameError = document.getElementById('nameError');
  const emailError = document.getElementById('emailError');
  const passwordError = document.getElementById('passwordError');
  const confirmError = document.getElementById('confirmError');

  const toggleRegPassword = document.getElementById('toggleRegPassword');
  const toggleConfirmPassword = document.getElementById('toggleConfirmPassword');
  const registerBtn = document.getElementById('registerBtn');

  function validateName(){
    const v = fullName.value.trim();
    if (!v) { nameError.textContent = 'Full name is required'; return false; }
    nameError.textContent = '';
    return true;
  }
  function validateEmail(){
    const v = email.value.trim();
    if (!v) { emailError.textContent = 'Email is required'; return false; }
    const ok = /.+@.+\..+/.test(v);
    emailError.textContent = ok ? '' : 'Enter a valid email';
    return ok;
  }
  function validatePassword(){
    const v = password.value;
    if (!v) { passwordError.textContent = 'Password is required'; return false; }
    if (v.length < 6) { passwordError.textContent = 'Must be at least 6 characters'; return false; }
    passwordError.textContent = '';
    return true;
  }
  function validateConfirm(){
    const v = confirm.value;
    if (!v) { confirmError.textContent = 'Please confirm your password'; return false; }
    if (v !== password.value) { confirmError.textContent = 'Passwords do not match'; return false; }
    confirmError.textContent = '';
    return true;
  }

  fullName.addEventListener('input', validateName);
  email.addEventListener('input', validateEmail);
  password.addEventListener('input', () => { validatePassword(); validateConfirm(); });
  confirm.addEventListener('input', validateConfirm);

  function setLoading(loading){
    registerBtn.disabled = loading;
    registerBtn.querySelector('span').textContent = loading ? 'Creating…' : 'Create account';
  }

  toggleRegPassword.addEventListener('click', () => {
    const isHidden = password.type === 'password';
    password.type = isHidden ? 'text' : 'password';
    toggleRegPassword.textContent = isHidden ? 'Hide' : 'Show';
    toggleRegPassword.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    password.focus();
  });
  toggleConfirmPassword.addEventListener('click', () => {
    const isHidden = confirm.type === 'password';
    confirm.type = isHidden ? 'text' : 'password';
    toggleConfirmPassword.textContent = isHidden ? 'Hide' : 'Show';
    toggleConfirmPassword.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    confirm.focus();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ok = validateName() & validateEmail() & validatePassword() & validateConfirm() & (terms.checked ? 1 : 0);
    if (!ok) {
      if (!terms.checked) alert('Please agree to the terms to continue');
      return;
    }

    setLoading(true);
    await new Promise(res => setTimeout(res, 900));

    try {
      // Store the email so sign-in can prefill
      localStorage.setItem('demo_login_email', email.value.trim());
    } catch(_) {}

    // Redirect to sign-in page
    window.location.href = 'index.html?registered=1';
  });
})();
