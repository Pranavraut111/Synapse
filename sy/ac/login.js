/**
 * Login / Signup Auth Page — login.js
 *
 * ── HOW TO CONFIGURE ──────────────────────────────────────────────────────
 * 1. Replace the firebaseConfig values below with your own project's config.
 *    (Firebase Console → Project Settings → Your Apps → SDK setup)
 *
 * 2. Change the redirect URLs (search for 'dashboard.html') to wherever
 *    you want users to land after a successful sign-in / sign-up.
 *
 * 3. The Firestore user document shape (line ~66) stores health-app fields.
 *    Remove / rename those fields as needed for your own project.
 * ─────────────────────────────────────────────────────────────────────────
 */

/* ─── 🔧 REPLACE THIS with your own Firebase config ──────────────────── */
const firebaseConfig = {
  apiKey:            "AIzaSyAWiD0IdloS31bXS9j8erG2k1nGn9qbc9Q",
  authDomain:        "aarogya-45341.firebaseapp.com",
  projectId:         "aarogya-45341",
  storageBucket:     "aarogya-45341.firebasestorage.app",
  messagingSenderId: "209885635296",
  appId:             "1:209885635296:web:24cd3be2577d1aa9aca685",
  measurementId:     "G-46199CJV8W"
};
/* ─────────────────────────────────────────────────────────────────────── */

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db   = firebase.firestore();

/* ─── Utility: Toast ──────────────────────────────────── */
const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg, type = 'info') {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.className = `toast toast-${type} show`;
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 4000);
}

function setLoading(btn, loading) {
  btn.disabled = loading;
  btn.dataset.og = btn.dataset.og || btn.textContent;
  btn.textContent = loading ? 'Please wait…' : btn.dataset.og;
}

/* ─── Panel Toggle — handled by inline script in login.html ─── */
// (No-op: panel switching is managed by the new auth-container HTML)

/* ─── SIGN UP ─────────────────────────────────────────── */
document.getElementById('signup-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name  = document.getElementById('su-name').value.trim();
  const email = document.getElementById('su-email').value.trim();
  const pwd   = document.getElementById('su-pwd').value;
  const btn   = document.getElementById('signup-btn');

  if (!name) { showToast('Please enter your full name.', 'error'); return; }
  if (pwd.length < 6) { showToast('Password must be at least 6 characters.', 'error'); return; }

  setLoading(btn, true);
  try {
    // 1. Create Firebase Auth user
    const cred = await auth.createUserWithEmailAndPassword(email, pwd);
    const uid  = cred.user.uid;

    // 2. Update display name in Auth
    await cred.user.updateProfile({ displayName: name });

    // 3. Save user profile to Firestore
    //    ✏️  Adjust these fields to match your project's data model
    await db.collection('users').doc(uid).set({
      uid,
      name,
      email,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      photoURL:  '',
      phone:     '',
    });

    showToast('Account created! Redirecting…', 'success');
    setTimeout(() => window.location.href = 'dashboard.html', 1200); // ✏️ change redirect
  } catch (err) {
    showToast(friendlyError(err.code), 'error');
    setLoading(btn, false);
  }
});

/* ─── SIGN IN ─────────────────────────────────────────── */
document.getElementById('signin-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('si-email').value.trim();
  const pwd   = document.getElementById('si-pwd').value;
  const btn   = document.getElementById('signin-btn');

  setLoading(btn, true);
  try {
    await auth.signInWithEmailAndPassword(email, pwd);
    showToast('Welcome back! Redirecting…', 'success');
    setTimeout(() => window.location.href = 'dashboard.html', 1000); // ✏️ change redirect
  } catch (err) {
    showToast(friendlyError(err.code), 'error');
    setLoading(btn, false);
  }
});

/* ─── GOOGLE AUTH ─────────────────────────────────────── */
const googleProvider = new firebase.auth.GoogleAuthProvider();

async function googleAuth() {
  try {
    const result = await auth.signInWithPopup(googleProvider);
    const user   = result.user;
    const uid    = user.uid;

    // Create Firestore profile for new Google users
    const docRef  = db.collection('users').doc(uid);
    const docSnap = await docRef.get();
    if (!docSnap.exists) {
      await docRef.set({
        uid,
        name:      user.displayName || 'New User',
        email:     user.email,
        photoURL:  user.photoURL || '',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        phone:     '',
      });
    }

    showToast('Signed in with Google! Redirecting…', 'success');
    setTimeout(() => window.location.href = 'dashboard.html', 1000); // ✏️ change redirect
  } catch (err) {
    showToast(friendlyError(err.code), 'error');
  }
}

const gSigninBtn = document.getElementById('google-signin');
const gSignupBtn = document.getElementById('google-signup');
if (gSigninBtn) gSigninBtn.addEventListener('click', (e) => { e.preventDefault(); googleAuth(); });
if (gSignupBtn) gSignupBtn.addEventListener('click', (e) => { e.preventDefault(); googleAuth(); });

/* ─── FORGOT PASSWORD ─────────────────────────────────── */
const forgotEl = document.getElementById('forgot-link');
if (forgotEl) forgotEl.addEventListener('click', async (e) => {
  e.preventDefault();
  const emailEl = document.getElementById('si-email');
  const email = emailEl ? emailEl.value.trim() : '';
  if (!email) { showToast('Enter your email above first.', 'error'); return; }
  try {
    await auth.sendPasswordResetEmail(email);
    showToast('Password reset email sent! Check your inbox.', 'success');
  } catch (err) {
    showToast(friendlyError(err.code), 'error');
  }
});

/* ─── AUTH STATE: redirect if already logged in ───────── */
auth.onAuthStateChanged((user) => {
  if (user) {
    window.location.href = 'dashboard.html'; // ✏️ change redirect
  }
});

/* ─── Friendly Error Messages ─────────────────────────── */
function friendlyError(code) {
  const map = {
    'auth/email-already-in-use':   'That email is already registered. Please sign in.',
    'auth/invalid-email':          'Invalid email address.',
    'auth/weak-password':          'Password must be at least 6 characters.',
    'auth/user-not-found':         'No account found with this email.',
    'auth/wrong-password':         'Incorrect password. Try again.',
    'auth/too-many-requests':      'Too many attempts. Please try again later.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'auth/popup-closed-by-user':   'Sign-in popup was closed.',
    'auth/invalid-credential':     'Invalid email or password.',
  };
  return map[code] || 'Something went wrong. Please try again.';
}

/* ─── Background animation handled by starfield canvas in login.html ──── */
