import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL;

function Login({ onLogin, theme, onThemeToggle }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const titleByMode = {
    login: "Sign in to your account",
    register: "Create your account",
    verify: "Verify your email",
    "setup-email": "Secure your account",
    "setup-verify": "Verify your email",
    forgot: "Forgot password",
    reset: "Reset your password",
  };

  const subtitleByMode = {
    login: "Access your secure Azure cloud workspace.",
    register: "Create an account and verify your email address.",
    verify: `Enter the 6-digit code sent to ${maskedEmail || email}.`,
    "setup-email": "Add an email address so your account can be verified and recovered.",
    "setup-verify": `Enter the 6-digit code sent to ${maskedEmail || email}.`,
    forgot: "Enter your verified email address to receive a reset code.",
    reset: "Enter the code from your email and choose a new password.",
  };

  const resetForm = () => {
    setPassword("");
    setConfirmPassword("");
    setCode("");
    setNewPassword("");
    setConfirmNewPassword("");
    setMessage("");
  };

  const completeLogin = (data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("username", data.username);
    localStorage.setItem("role", data.role);
    localStorage.setItem("userId", String(data.userId));

    onLogin(
      data.username,
      data.role,
      data.userId,
      data.email || "",
      data.emailVerified === true
    );
  };

  const request = async (endpoint, body) => {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    if (!username.trim() || !password) {
      setMessage("Enter your username/email and password.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const data = await request("/api/auth/login", {
        username: username.trim(),
        password,
      });

      if (data.requiresEmailSetup) {
        setSetupToken(data.setupToken);
        setMode("setup-email");
        setMessage(data.message || "Add an email address to continue.");
        return;
      }

      if (data.requiresVerification) {
        setEmail(data.email || "");
        setMaskedEmail(data.maskedEmail || data.email || "");
        setMode("verify");
        setMessage("Your account is waiting for email verification.");
        return;
      }

      completeLogin(data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();

    if (!username.trim() || !email.trim() || !password) {
      setMessage("Username, email and password are required.");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const data = await request("/api/auth/register", {
        username: username.trim(),
        email: email.trim(),
        password,
      });

      setMaskedEmail(data.maskedEmail || email.trim());
      setMode("verify");
      setCode("");
      setMessage(data.message);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();

    if (!code.trim()) {
      setMessage("Enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const data = await request("/api/auth/verify-email", {
        email,
        code: code.trim(),
      });

      setMode("login");
      setPassword("");
      setConfirmPassword("");
      setCode("");
      setMessage(data.message);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSetupEmail = async (event) => {
    event.preventDefault();

    if (!email.trim()) {
      setMessage("Enter an email address.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const data = await request("/api/auth/setup-email", {
        setupToken,
        email: email.trim(),
      });

      setMaskedEmail(data.maskedEmail || email.trim());
      setMode("setup-verify");
      setCode("");
      setMessage(data.message);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSetupVerify = async (event) => {
    event.preventDefault();

    if (!code.trim()) {
      setMessage("Enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const data = await request("/api/auth/verify-setup-email", {
        setupToken,
        code: code.trim(),
      });

      completeLogin(data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (event) => {
    event.preventDefault();

    if (!email.trim()) {
      setMessage("Enter your verified email address.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const data = await request("/api/auth/forgot-password", {
        email: email.trim(),
      });

      setMode("reset");
      setCode("");
      setNewPassword("");
      setConfirmNewPassword("");
      setMessage(data.message);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (event) => {
    event.preventDefault();

    if (!code.trim() || !newPassword) {
      setMessage("Enter the reset code and a new password.");
      return;
    }

    if (newPassword.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const data = await request("/api/auth/reset-password", {
        email: email.trim(),
        code: code.trim(),
        newPassword,
      });

      setMode("login");
      setUsername("");
      setPassword("");
      setCode("");
      setMessage(data.message);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const resendVerification = async () => {
    if (!email) return;

    setLoading(true);
    setMessage("");

    try {
      if (mode === "setup-verify") {
        const data = await request("/api/auth/setup-email", {
          setupToken,
          email,
        });
        setMessage(data.message);
      } else {
        const data = await request("/api/auth/resend-verification", {
          email,
        });
        setMessage(data.message);
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 caret-blue-600 outline-none transition-colors duration-150 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:caret-blue-300 dark:placeholder:text-slate-500 dark:focus:border-blue-400 dark:focus:ring-blue-950";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300";

  const renderForm = () => {
    if (mode === "login") {
      return (
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label htmlFor="login-username" className={labelClass}>
              Username or email
            </label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter username or email"
              className={inputClass}
              autoComplete="username"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label htmlFor="login-password" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setMessage("");
                  setPassword("");
                }}
                className="text-xs font-medium text-blue-600 hover:text-blue-800 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 dark:text-blue-400 dark:hover:text-blue-200 dark:focus-visible:ring-offset-slate-900"
              >
                Forgot password?
              </button>
            </div>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
              className={inputClass}
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-slate-900 px-4 py-3 font-medium text-white transition-all duration-150 hover:-translate-y-px hover:bg-blue-700 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-blue-100 dark:focus-visible:ring-offset-slate-900"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
      );
    }

    if (mode === "register") {
      return (
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label htmlFor="register-username" className={labelClass}>Username</label>
            <input id="register-username" type="text" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Choose username" className={inputClass} />
          </div>
          <div>
            <label htmlFor="register-email" className={labelClass}>Email</label>
            <input id="register-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className={inputClass} autoComplete="email" />
          </div>
          <div>
            <label htmlFor="register-password" className={labelClass}>Password</label>
            <input id="register-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className={inputClass} autoComplete="new-password" />
          </div>
          <div>
            <label htmlFor="register-confirm" className={labelClass}>Confirm password</label>
            <input id="register-confirm" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Repeat password" className={inputClass} autoComplete="new-password" />
          </div>
          <button type="submit" disabled={loading} className="w-full rounded-xl bg-slate-900 px-4 py-3 font-medium text-white transition-all duration-150 hover:-translate-y-px hover:bg-blue-700 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-blue-100 dark:focus-visible:ring-offset-slate-900">
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>
      );
    }

    if (mode === "verify" || mode === "setup-verify") {
      return (
        <form onSubmit={mode === "verify" ? handleVerify : handleSetupVerify} className="space-y-5">
          <div>
            <label htmlFor="verification-code" className={labelClass}>Verification code</label>
            <input
              id="verification-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
              placeholder="6-digit code"
              className={`${inputClass} text-center text-lg font-semibold tracking-[0.35em]`}
              autoComplete="one-time-code"
            />
          </div>
          <button type="submit" disabled={loading} className="w-full rounded-xl bg-slate-900 px-4 py-3 font-medium text-white transition-all duration-150 hover:-translate-y-px hover:bg-blue-700 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-blue-100 dark:focus-visible:ring-offset-slate-900">
            {loading ? "Verifying..." : "Verify Email"}
          </button>
          <button type="button" onClick={resendVerification} disabled={loading} className="w-full text-sm font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50 dark:text-blue-400 dark:hover:text-blue-300">
            Resend code
          </button>
        </form>
      );
    }

    if (mode === "setup-email") {
      return (
        <form onSubmit={handleSetupEmail} className="space-y-5">
          <div>
            <label htmlFor="setup-email" className={labelClass}>Email address</label>
            <input id="setup-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className={inputClass} autoComplete="email" />
          </div>
          <button type="submit" disabled={loading} className="w-full rounded-xl bg-slate-900 px-4 py-3 font-medium text-white transition-all duration-150 hover:-translate-y-px hover:bg-blue-700 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-blue-100 dark:focus-visible:ring-offset-slate-900">
            {loading ? "Sending code..." : "Send Verification Code"}
          </button>
        </form>
      );
    }

    if (mode === "forgot") {
      return (
        <form onSubmit={handleForgot} className="space-y-5">
          <div>
            <label htmlFor="forgot-email" className={labelClass}>Verified email</label>
            <input id="forgot-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className={inputClass} autoComplete="email" />
          </div>
          <button type="submit" disabled={loading} className="w-full rounded-xl bg-slate-900 px-4 py-3 font-medium text-white transition-all duration-150 hover:-translate-y-px hover:bg-blue-700 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-blue-100 dark:focus-visible:ring-offset-slate-900">
            {loading ? "Sending..." : "Send Reset Code"}
          </button>
        </form>
      );
    }

    return (
      <form onSubmit={handleReset} className="space-y-4">
        <div>
          <label htmlFor="reset-code" className={labelClass}>Reset code</label>
          <input id="reset-code" type="text" inputMode="numeric" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} placeholder="6-digit code" className={`${inputClass} text-center text-lg font-semibold tracking-[0.35em]`} autoComplete="one-time-code" />
        </div>
        <div>
          <label htmlFor="new-password" className={labelClass}>New password</label>
          <input id="new-password" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 8 characters" className={inputClass} autoComplete="new-password" />
        </div>
        <div>
          <label htmlFor="confirm-new-password" className={labelClass}>Confirm new password</label>
          <input id="confirm-new-password" type="password" value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} placeholder="Repeat new password" className={inputClass} autoComplete="new-password" />
        </div>
        <button type="submit" disabled={loading} className="w-full rounded-xl bg-slate-900 px-4 py-3 font-medium text-white transition-all duration-150 hover:-translate-y-px hover:bg-blue-700 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-blue-100 dark:focus-visible:ring-offset-slate-900">
          {loading ? "Resetting..." : "Reset Password"}
        </button>
      </form>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 transition-colors dark:bg-[#0f1115] dark:text-slate-100">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md items-center justify-center">
        <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="mb-6 flex justify-end">
            <button
              type="button"
              onClick={onThemeToggle}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {theme === "dark" ? "☀" : "☾"}
            </button>
          </div>

          <div className="mb-7 text-center">
            <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-slate-100">
              Cloud File <span className="bg-gradient-to-r from-blue-600 to-indigo-500 bg-clip-text text-transparent dark:from-blue-400 dark:to-indigo-400">Manager</span>
            </h1>
            <h2 className="mt-5 text-base font-semibold text-slate-800 dark:text-slate-200">{titleByMode[mode]}</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{subtitleByMode[mode]}</p>
          </div>

          {message && (
            <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300">
              {message}
            </div>
          )}

          {renderForm()}

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {mode === "login" && (
              <>
                Don&apos;t have an account?
                <button type="button" onClick={() => { resetForm(); setMode("register"); }} className="ml-1 font-medium text-blue-600 hover:text-blue-800 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 dark:text-blue-400 dark:hover:text-blue-200 dark:focus-visible:ring-offset-slate-900">Register</button>
              </>
            )}

            {mode === "register" && (
              <>
                Already have an account?
                <button type="button" onClick={() => { resetForm(); setMode("login"); }} className="ml-1 font-medium text-blue-600 hover:text-blue-800 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 dark:text-blue-400 dark:hover:text-blue-200 dark:focus-visible:ring-offset-slate-900">Login</button>
              </>
            )}

            {["verify", "forgot", "reset", "setup-email", "setup-verify"].includes(mode) && (
              <button type="button" onClick={() => { resetForm(); setSetupToken(""); setMode("login"); }} className="font-medium text-blue-600 hover:text-blue-800 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 dark:text-blue-400 dark:hover:text-blue-200 dark:focus-visible:ring-offset-slate-900">Back to login</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;