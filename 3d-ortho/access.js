// 3D Ortho early access: email-code sign-in, request form, and request status.
// Access is decided by Faisal; this page only shows where a request stands.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://evvniyinywrykaquckjn.supabase.co";
const SUPABASE_KEY = "sb_publishable_7Xfzkwx8HqSgG5x2myQWjw_7CPJQy-y";
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

const root = document.getElementById("access");
const $ = (sel) => root.querySelector(sel);
let pendingEmail = "";

function show(name, focus = true) {
  root.querySelectorAll("[data-step]").forEach((el) => { el.hidden = el.dataset.step !== name; });
  if (focus) root.querySelectorAll("[data-step]:not([hidden]) input, [data-step]:not([hidden]) select")[0]?.focus({ preventScroll: true });
}
function setError(step, msg) {
  const el = root.querySelector(`[data-step="${step}"] .err`);
  if (el) { el.textContent = msg || ""; el.hidden = !msg; }
}
function busy(btn, on) { btn.disabled = on; btn.setAttribute("aria-busy", on ? "true" : "false"); }

async function refresh(focus = true) {
  const { data: { session } } = await sb.auth.getSession();
  root.querySelector(".who").hidden = !session;
  if (!session) { show("email", focus); return; }
  $(".who b").textContent = session.user.email;
  const { data, error } = await sb.from("access_requests").select("status").eq("user_id", session.user.id).maybeSingle();
  if (error) { show("form"); setError("form", "Couldn't load your request. Please reload the page."); return; }
  if (!data) { show("form", focus); return; }
  show(data.status, false); // pending | approved | declined
}

// 1. Email -> send a code
$('[data-step="email"] form').addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.submitter; setError("email");
  pendingEmail = $("#acc-email").value.trim().toLowerCase();
  busy(btn, true);
  const { error } = await sb.auth.signInWithOtp({ email: pendingEmail, options: { shouldCreateUser: true } });
  busy(btn, false);
  if (error) { setError("email", error.status === 429 ? "Too many codes requested. Please wait a few minutes and try again." : "The code couldn't be sent. Check the address and try again."); return; }
  $(".sent-to").textContent = pendingEmail;
  $("#acc-code").value = "";
  show("code");
});

// 2. Code -> signed in
$('[data-step="code"] form').addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.submitter; setError("code");
  const token = $("#acc-code").value.replace(/\D/g, "");
  busy(btn, true);
  const { error } = await sb.auth.verifyOtp({ email: pendingEmail, token, type: "email" });
  busy(btn, false);
  if (error) { setError("code", "That code didn't work. Check it, or ask for a new one."); return; }
  refresh();
});
$(".other-email").addEventListener("click", () => show("email"));

// 3. Request form
$('[data-step="form"] form').addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.submitter; setError("form");
  const v = (id) => $(id).value.trim();
  busy(btn, true);
  const { error } = await sb.rpc("request_access", {
    p_name: v("#acc-name"), p_role: v("#acc-role"), p_institution: v("#acc-inst"),
    p_country: v("#acc-country"), p_note: v("#acc-note"),
  });
  busy(btn, false);
  if (error) { setError("form", "Your request couldn't be sent. Please check the fields and try again."); return; }
  refresh();
});

$(".signout").addEventListener("click", async () => { await sb.auth.signOut(); pendingEmail = ""; refresh(); });

refresh(false);
