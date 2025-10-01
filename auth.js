
// --- auth.js (include this at the end of every page) ---
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://rzayquyoxuezrxstutla.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ6YXlxdXlveHVlenJ4c3R1dGxhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ5OTkyNjgsImV4cCI6MjA3MDU3NTI2OH0.vqHFRbrFpys67mFN6b5W8G_JaO_X6TvLzBCBdgw_6as";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
window.supabase = supabase; // other scripts can use it

const qs = new URLSearchParams(location.search);
const nextUrl = qs.get("next"); // for redirects after login

async function renderAuthState() {
  const { data: { session } } = await supabase.auth.getSession();
  // Update navbar link
  document.querySelectorAll('a[href="login.html"]').forEach(link => {
    if (session?.user) {
      link.textContent = "Logout";
      link.onclick = async (e) => { e.preventDefault(); await supabase.auth.signOut(); location.href = "dashboard.html"; };
    } else {
      link.textContent = "Login";
      link.onclick = null;
    }
  });

  // If user is already logged in and we're on login page, bounce to destination
  if (session?.user && location.pathname.endsWith("login.html")) {
    location.href = nextUrl || "flashcards.html";
  }

  // Optional: if we're on home and logged in, make the CTA go to flashcards
  const cta = document.querySelector('[data-cta]');
  if (cta) {
    if (session?.user) { cta.textContent = "Go to Flashcards"; cta.href = "flashcards.html"; }
    else { cta.textContent = "Let’s get started"; cta.href = "login.html"; }
  }
}

supabase.auth.onAuthStateChange(renderAuthState);
renderAuthState();

// Export a helper you can call at top of protected pages
window.requireAuth = async function(requireLoginDest = location.pathname.replace(/^\//,'')) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) location.href = `login.html?next=${encodeURIComponent(requireLoginDest)}`;
};

// ... keep the top of auth.js as you have it ...

// Wait for a session (handles the brief restore delay after login)
async function waitForSession(timeoutMs = 4000) {
    // first, see if we already have it
    let { data: { session } } = await supabase.auth.getSession();
    if (session) return session;
  
    // otherwise, wait for onAuthStateChange OR timeout
    return await new Promise((resolve) => {
      const timer = setTimeout(async () => {
        // one last check before giving up
        let { data: { session } } = await supabase.auth.getSession();
        resolve(session || null);
        unsub && unsub();
      }, timeoutMs);
  
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
        if (s) {
          clearTimeout(timer);
          resolve(s);
          subscription.unsubscribe();
        }
      });
  
      var unsub = () => subscription.unsubscribe();
    });
  }
  
  // Guard helper for protected pages (waits before deciding)
  window.requireAuth = async function(requireLoginDest = location.pathname.replace(/^\//,'')) {
    const session = await waitForSession(4000);
    if (!session) {
      location.href = `login.html?next=${encodeURIComponent(requireLoginDest)}`;
    }
  };
  

// Add to auth.js
function showSnoopyLoader(text) {
  document.body.insertAdjacentHTML('beforeend', `
    <div class="snoopy-loader">
      <img src="assets/snoopy-typing.gif" alt="Snoopy working hard">
      <p>${text}</p>
    </div>
  `);
}


// Update ALL navbars when auth state changes
function updateAllNavAuth() {
  document.querySelectorAll('#auth-link').forEach(link => {
    if (supabase.auth.session()) {
      link.textContent = 'Logout';
      link.onclick = () => supabase.auth.signOut().then(() => location.reload());
    } else {
      link.textContent = 'Login';
      link.href = 'login.html';
      link.onclick = null;
    }
  });
}

// Initialize on load + auth changes
supabase.auth.onAuthStateChange(updateAllNavAuth);
document.addEventListener('DOMContentLoaded', updateAllNavAuth);