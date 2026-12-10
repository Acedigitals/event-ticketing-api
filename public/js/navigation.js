import { clearSession, getSession } from './session.js';

const SESSION_KEY = 'event-ticketing-session';
const navigation = document.querySelector('.site-nav');

if (navigation) {
  const loginLink = navigation.querySelector('[data-auth-login]');
  const logoutButton = navigation.querySelector('[data-auth-logout]');

  if (!loginLink || !logoutButton) {
    throw new Error('Account navigation is missing its login or logout control');
  }

  function updateNavigation() {
    const loggedIn = getSession() !== null;
    loginLink.hidden = loggedIn;
    logoutButton.hidden = !loggedIn;
  }

  logoutButton.addEventListener('click', () => {
    clearSession();
    window.location.assign('/login.html');
  });

  window.addEventListener('event-ticketing:sessionchange', updateNavigation);
  window.addEventListener('storage', (event) => {
    if (event.key === SESSION_KEY || event.key === null) updateNavigation();
  });
  updateNavigation();
}
