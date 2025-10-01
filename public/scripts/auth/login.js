console.log("Login script loaded!");

// scripts/auth/login.js
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

// FIXED: Proper Supabase initialization
const supabaseUrl = 'https://rzayquyoxuezrxstutla.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ6YXlxdXlveHVlenJ4c3R1dGxhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQ5OTkyNjgsImV4cCI6MjA3MDU3NTI2OH0.vqHFRbrFpys67mFN6b5W8G_JaO_X6TvLzBCBdgw_6as';

console.log("Supabase URL:", supabaseUrl);
console.log("Supabase Key:", supabaseKey ? "***loaded***" : "MISSING");

// FIXED: Correct client creation
const supabase = createClient(supabaseUrl, supabaseKey);

// DOM Elements
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const loginBtn = document.getElementById('btnLogin');
const signupBtn = document.getElementById('btnSignup');
const resetBtn = document.getElementById('btnReset');
const messageEl = document.getElementById('loginMsg');
const loadingScreen = document.getElementById('loading-screen');
const nextUrl = new URLSearchParams(window.location.search).get('next') || 'dashboard.html'; // Changed to home.html

console.log("DOM Elements loaded:", {
  emailInput: !!emailInput,
  passwordInput: !!passwordInput,
  loginBtn: !!loginBtn,
  signupBtn: !!signupBtn,
  resetBtn: !!resetBtn,
  messageEl: !!messageEl,
  loadingScreen: !!loadingScreen
});

// Show loading screen
function showLoading(text) {
  if (loadingScreen) {
    loadingScreen.style.display = 'flex';
    const loginText = loadingScreen.querySelector('.login-text');
    if (loginText) loginText.textContent = text;
  }
  const loginForm = document.getElementById('login-form');
  if (loginForm) loginForm.style.display = 'none';
}

// Hide loading screen
function hideLoading() {
  if (loadingScreen) loadingScreen.style.display = 'none';
  const loginForm = document.getElementById('login-form');
  if (loginForm) loginForm.style.display = 'block';
}

// Show message
function showMessage(text, isError = false) {
  if (messageEl) {
    messageEl.textContent = text;
    messageEl.style.color = isError ? '#ff0000' : '#d81b60';
    messageEl.style.fontWeight = isError ? 'bold' : 'normal';
    
    if (isError) {
      messageEl.classList.add('error-message');
      setTimeout(() => {
        if (messageEl) messageEl.classList.remove('error-message');
      }, 3000);
    }
  }
}

// Handle Login - FIXED
loginBtn.addEventListener('click', async () => {
  console.log("Login button clicked");
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  
  if (!email || !password) {
    showMessage('Please fill in all fields', true);
    return;
  }

  showLoading('Logging in...');
  
  try {
    console.log("Attempting Supabase login...");
    const { data, error } = await supabase.auth.signInWithPassword({ 
      email, 
      password 
    });
    
    if (error) {
      console.error("Login error:", error);
      throw error;
    }
    
    console.log("Login successful!", data);
    showMessage('Login successful! Redirecting...');
    
    // Brief delay to show success message
    setTimeout(() => {
      window.location.href = nextUrl;
    }, 1500);
    
  } catch (error) {
    console.error("Login failed:", error);
    hideLoading();
    showMessage(error.message || 'Login failed. Please try again.', true);
  }
});

// Handle Signup - FIXED
signupBtn.addEventListener('click', async () => {
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  
  if (!email || !password) {
    showMessage('Please fill in all fields', true);
    return;
  }

  if (password.length < 6) {
    showMessage('Password must be at least 6 characters', true);
    return;
  }

  showLoading('Woodstock is setting up your account...');
  
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: email.split('@')[0],
          created_at: new Date().toISOString()
        }
      }
    });
    
    if (error) throw error;
    
    showMessage(`🎉 Check your email (${email}) for confirmation!`);
    hideLoading();
    
    // Clear form after successful signup
    emailInput.value = '';
    passwordInput.value = '';
    
  } catch (error) {
    hideLoading();
    showMessage(error.message || 'Signup failed. Please try again.', true);
  }
});

// Handle Password Reset - FIXED
resetBtn.addEventListener('click', async () => {
  const email = emailInput.value.trim();
  
  if (!email) {
    showMessage('Please enter your email', true);
    return;
  }

  showLoading('Sending reset link...');
  
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/passwordreset.html`
    });
    
    if (error) throw error;
    
    showMessage(`📧 Password reset link sent to ${email}`);
    hideLoading();
  } catch (error) {
    hideLoading();
    showMessage(error.message || 'Failed to send reset email.', true);
  }
});

// Check if already logged in - FIXED
async function checkAuth() {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error("Session check error:", error);
      return;
    }
    
    if (session?.user) {
      console.log("User already logged in, redirecting...");
      window.location.href = nextUrl;
    }
  } catch (error) {
    console.error("Auth check failed:", error);
  }
}

// FIXED: Add enter key support
document.addEventListener('DOMContentLoaded', function() {
  // Check auth when page loads
  checkAuth();
  
  // Enter key support
  passwordInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
      loginBtn.click();
    }
  });
});

// FIXED: Add real-time auth state listener
supabase.auth.onAuthStateChange((event, session) => {
  console.log('Auth state changed:', event, session);
  
  if (event === 'SIGNED_IN' && session) {
    console.log('User signed in automatically');
  }
});

// Test Supabase connection
async function testConnection() {
  try {
    const { data, error } = await supabase.from('_test').select('*').limit(1);
    console.log("Supabase connection test:", error ? "FAILED" : "SUCCESS", error);
  } catch (e) {
    console.error("Supabase test error:", e);
  }
}
testConnection();