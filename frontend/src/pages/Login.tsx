import { useState } from "react";
import type { FormEvent } from "react";

import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import axios from "axios";
import toast from "react-hot-toast";

import {
  ScanSearch,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  Activity,
  Globe,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (submitting) return;

    setError("");

    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }

    setSubmitting(true);

    try {
      const user = await login({
        email,
        password,
      });

      toast.success(`Welcome back, ${user.name}!`);

      navigate(
        user.role === "admin" ? "/admin" : "/",
        { replace: true }
      );
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message ||
          "Unable to connect to the server."
        : error instanceof Error
          ? error.message
          : "Login failed. Please try again.";

      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050b19] px-5 py-10 text-white">

      {/* Animated Background */}

      <motion.div
        aria-hidden="true"
        animate={{
          x: [0, 80, 0],
          y: [0, 50, 0],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute left-0 top-0 h-96 w-96 rounded-full bg-blue-600/15 blur-[120px]"
      />

      <motion.div
        aria-hidden="true"
        animate={{
          x: [0, -60, 0],
          y: [0, -80, 0],
        }}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-indigo-600/15 blur-[120px]"
      />

      <div className="relative z-10 grid w-full max-w-6xl items-center gap-12 lg:grid-cols-2">

        {/* Left Branding Section */}

        <motion.section
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="hidden lg:block"
        >

          <div className="flex items-center gap-4">

            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/25">
              <ScanSearch size={32} />
            </div>

            <div>
              <h1 className="text-3xl font-bold">
                Audit<span className="text-blue-400">AI</span>
              </h1>

              <p className="text-sm text-slate-400">
                Intelligence Platform
              </p>
            </div>

          </div>

          <div className="mt-12 inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-300">
            <Sparkles size={16} />
            AI WEBSITE INTELLIGENCE
          </div>

          <h2 className="gradient-text mt-6 text-5xl font-extrabold leading-tight">
            Smarter audits.
            <br />
            Better websites.
          </h2>

          <p className="mt-6 max-w-md text-base leading-8 text-slate-300">
            Discover website issues, improve performance,
            and unlock intelligent optimization insights
            from one powerful workspace.
          </p>

          <div className="mt-10 space-y-5">

            {[
              {
                icon: Globe,
                title: "Comprehensive Website Analysis",
              },
              {
                icon: Activity,
                title: "Performance and SEO Insights",
              },
              {
                icon: ShieldCheck,
                title: "Secure Authentication",
              },
            ].map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="flex items-center gap-4"
                >

                  <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-3 text-blue-400">
                    <Icon size={22} />
                  </div>

                  <span className="text-sm font-medium text-slate-300">
                    {feature.title}
                  </span>

                </div>
              );
            })}

          </div>

        </motion.section>

        {/* Login Form */}

        <motion.section
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto w-full max-w-md rounded-3xl border border-[#243554] bg-[#0b1427]/90 p-7 shadow-2xl backdrop-blur-xl sm:p-10"
        >

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/25 bg-blue-500/10 text-blue-400">
            <LockKeyhole size={30} />
          </div>

          <div className="mt-6 text-center">

            <h2 className="text-3xl font-bold text-white">
              Welcome Back
            </h2>

            <p className="mt-3 text-sm text-slate-400">
              Sign in to your AuditAI workspace.
            </p>

          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-5"
          >

            {/* Email */}

            <div>

              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Email Address
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-[#243554] bg-[#080f20] px-4 transition focus-within:border-blue-500">

                <Mail
                  size={20}
                  className="shrink-0 text-blue-400"
                />

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                  placeholder="you@example.com"
                  required
                  disabled={submitting}
                  className="w-full bg-transparent py-4 text-sm text-white outline-none placeholder:text-slate-500"
                />

              </div>

            </div>

            {/* Password */}

            <div>

              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Password
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-[#243554] bg-[#080f20] px-4 transition focus-within:border-blue-500">

                <LockKeyhole
                  size={20}
                  className="shrink-0 text-blue-400"
                />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  placeholder="Enter your password"
                  required
                  disabled={submitting}
                  className="min-w-0 flex-1 bg-transparent py-4 text-sm text-white outline-none placeholder:text-slate-500"
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  className="text-slate-400 transition hover:text-blue-400"
                >
                  {showPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>

              </div>

            </div>

            {/* Error Message */}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-sm text-red-300"
              >
                {error}
              </div>
            )}

            {/* Login Button */}

            <motion.button
              whileHover={{ scale: submitting ? 1 : 1.02 }}
              whileTap={{ scale: submitting ? 1 : 0.98 }}
              type="submit"
              disabled={submitting}
              className="premium-button flex w-full items-center justify-center gap-3 py-4 font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >

              {submitting ? (
                <>
                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={20} />
                </>
              )}

            </motion.button>

          </form>

          <div className="my-7 h-px bg-[#243554]" />

          <p className="text-center text-sm text-slate-400">

            Don't have an account?{" "}

            <Link
              to="/register"
              className="font-semibold text-blue-400 transition hover:text-blue-300"
            >
              Create Account
            </Link>

          </p>

          <div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={16} />
            Secure workspace authentication
          </div>

        </motion.section>

      </div>

    </main>
  );
}

export default Login;