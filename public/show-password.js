// Eye button: switches the password box between dots and plain text.
// Used by views/login.ejs and views/signup.ejs.
const passwordInput = document.getElementById('password');
const eye = document.getElementById('eye');

eye.addEventListener('click', () => {
  const isHidden = passwordInput.type === 'password';
  passwordInput.type = isHidden ? 'text' : 'password';
  eye.classList.toggle('showing', isHidden);
  eye.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
});
