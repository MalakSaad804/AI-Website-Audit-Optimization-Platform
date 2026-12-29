import { useState } from "react";
import type { FormEvent } from "react";

import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import axios from "axios";
import toast from "react-hot-toast";

import {
  ScanSearch,
  UserRound,
  UserPlus,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Globe,
  Gauge,
  ChartNoAxesCombined,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const reducedMotion = useReducedMotion();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const passwordChecks = [
    {
      label: "At least 8 characters",
      valid: formData.password.length >= 8,
    },
    {
      label: "Contains an uppercase letter",
      valid: /[A-Z]/.test(formData.password),
    },
    {
      label: "Contains a number",
      valid: /[0-9]/.test(formData.password),
    },
    {
      label: "Contains a special character",
      valid: /[^A-Za-z0-9]/.test(formData.password),
    },
  ];

  const passwordStrength = passwordChecks.filter(
    (check) => check.valid
  ).length;

  const strengthColors = [
    "bg-slate-700",
    "bg-red-500",
    "bg-orange-500",
    "bg-yellow-500",
    "bg-emerald-500",
  ];

  const strengthLabels = [
    "Enter password",
    "Weak",
    "Fair",
    "Good",
    "Strong",
  ];

  const handleChange = (
    field: keyof typeof formData,
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (submitting) return;

    setError("");

    if (formData.name.trim().length < 2) {
      setError("Please enter a valid full name.");
      return;
    }

    if (!formData.email.trim()) {
      setError("Email address is required.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (
      new TextEncoder().encode(formData.password).length > 72
    ) {
      setError("Password must not exceed 72 bytes.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      const user = await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
      });

      toast.success(`Welcome to AuditAI, ${user.name}!`);

      navigate("/", { replace: true });
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message ||
          "Unable to connect to the server."
        : error instanceof Error
          ? error.message
          : "Registration failed. Please try again.";

      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputWrapper =
    "flex items-center gap-3 rounded-xl border border-[#243554] bg-[#080f20] px-4 transition focus-within:border-blue-500";

  const inputClass =
    "min-w-0 flex-1 bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-500";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-300";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050b19] px-5 py-10 text-white">

      {/* Animated Background */}

      <motion.div
        aria-hidden="true"
        animate={
          reducedMotion
            ? undefined
            : {
                x: [0, 80, 0],
                y: [0, 50, 0],
              }
        }
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute left-0 top-0 h-96 w-96 rounded-full bg-blue-600/15 blur-[120px]"
      />

      <motion.div
        aria-hidden="true"
        animate={
          reducedMotion
            ? undefined
            : {
                x: [0, -60, 0],
                y: [0, -80, 0],
              }
        }
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-indigo-600/15 blur-[120px]"
      />

      <div className="relative z-10 grid w-full max-w-6xl items-center gap-12 lg:grid-cols-2">

        {/* Branding Section */}

        <motion.section
          initial={
            reducedMotion
              ? false
              : { opacity: 0, x: -30 }
          }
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
            YOUR INTELLIGENT WORKSPACE
          </div>

          <h2 className="gradient-text mt-6 text-5xl font-extrabold leading-tight">
            Analyze smarter.
            <br />
            Optimize better.
            <br />
            Grow faster.
          </h2>

          <p className="mt-6 max-w-md text-base leading-8 text-slate-300">
            Create your AuditAI workspace and discover
            opportunities to improve website quality,
            performance and digital visibility.
          </p>

          <div className="mt-10 space-y-5">

            {[
              {
                icon: Globe,
                title: "Comprehensive Website Audits",
              },
              {
                icon: Gauge,
                title: "Intelligent Performance Analysis",
              },
              {
                icon: ChartNoAxesCombined,
                title: "Actionable Optimization Insights",
              },
              {
                icon: ShieldCheck,
                title: "Personal Workspace",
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

        {/* Registration Form */}

        <motion.section
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 25 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto w-full max-w-lg rounded-3xl border border-[#243554] bg-[#0b1427]/90 p-7 shadow-2xl backdrop-blur-xl sm:p-9"
        >

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/25 bg-blue-500/10 text-blue-400">
            <UserPlus size={28} />
          </div>

          <div className="mt-5 text-center">

            <h2 className="text-3xl font-bold text-white">
              Create Account
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Start your intelligent website audit journey.
            </p>

          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-7 space-y-4"
          >

            {/* Full Name */}

            <div>

              <label htmlFor="name" className={labelClass}>
                Full Name
              </label>

              <div className={inputWrapper}>

                <UserRound
                  size={20}
                  className="shrink-0 text-blue-400"
                />

                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  value={formData.name}
                  onChange={(event) =>
                    handleChange("name", event.target.value)
                  }
                  placeholder="Enter your full name"
                  minLength={2}
                  required
                  disabled={submitting}
                  className={inputClass}
                />

              </div>

            </div>

            {/* Email Address */}

            <div>

              <label htmlFor="email" className={labelClass}>
                Email Address
              </label>

              <div className={inputWrapper}>

                <Mail
                  size={20}
                  className="shrink-0 text-blue-400"
                />

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={(event) =>
                    handleChange("email", event.target.value)
                  }
                  placeholder="you@example.com"
                  required
                  disabled={submitting}
                  className={inputClass}
                />

              </div>

            </div>

            {/* Password */}

            <div>

              <label htmlFor="password" className={labelClass}>
                Password
              </label>

              <div className={inputWrapper}>

                <LockKeyhole
                  size={20}
                  className="shrink-0 text-blue-400"
                />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={(event) =>
                    handleChange("password", event.target.value)
                  }
                  placeholder="Create a strong password"
                  minLength={8}
                  required
                  disabled={submitting}
                  className={inputClass}
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  className="text-slate-400 hover:text-blue-400"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

              {/* Password Strength */}

              <div className="mt-3">

                <div className="flex gap-2">

                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        passwordStrength >= level
                          ? strengthColors[passwordStrength]
                          : "bg-slate-700"
                      }`}
                    />
                  ))}

                </div>

                <p
                  aria-live="polite"
                  className="mt-2 text-xs text-slate-400"
                >
                  Password strength:{" "}
                  {strengthLabels[passwordStrength]}
                </p>

              </div>

              {formData.password && (
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">

                  {passwordChecks.map((check) => (
                    <div
                      key={check.label}
                      className={`flex items-center gap-2 text-xs ${
                        check.valid
                          ? "text-emerald-400"
                          : "text-slate-500"
                      }`}
                    >

                      <CheckCircle2
                        size={14}
                        className="shrink-0"
                      />

                      {check.label}

                    </div>
                  ))}

                </div>
              )}

            </div>

            {/* Confirm Password */}

            <div>

              <label
                htmlFor="confirmPassword"
                className={labelClass}
              >
                Confirm Password
              </label>

              <div className={inputWrapper}>

                <LockKeyhole
                  size={20}
                  className="shrink-0 text-blue-400"
                />

                <input
                  id="confirmPassword"
                  type={
                    showConfirmPassword ? "text" : "password"
                  }
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={(event) =>
                    handleChange(
                      "confirmPassword",
                      event.target.value
                    )
                  }
                  placeholder="Confirm your password"
                  required
                  disabled={submitting}
                  className={inputClass}
                />

                <button
                  type="button"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  onClick={() =>
                    setShowConfirmPassword(
                      (previous) => !previous
                    )
                  }
                  className="text-slate-400 hover:text-blue-400"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

              {formData.confirmPassword &&
                formData.password !== formData.confirmPassword && (
                  <p className="mt-2 text-xs text-red-400">
                    Passwords do not match.
                  </p>
                )}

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

            {/* Register Button */}

            <motion.button
              type="submit"
              disabled={submitting}
              whileHover={{
                scale: submitting || reducedMotion ? 1 : 1.02,
              }}
              whileTap={{
                scale: submitting || reducedMotion ? 1 : 0.98,
              }}
              className="premium-button flex w-full items-center justify-center gap-3 py-4 font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >

              {submitting ? (
                <>
                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />
                  Creating Account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight size={20} />
                </>
              )}

            </motion.button>

          </form>

          <div className="my-6 h-px bg-[#243554]" />

          <p className="text-center text-sm text-slate-400">

            Already have an account?{" "}

            <Link
              to="/login"
              className="font-semibold text-blue-400 transition hover:text-blue-300"
            >
              Sign In
            </Link>

          </p>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={16} />
            Secure account registration
          </div>

        </motion.section>

      </div>

    </main>
  );
}

export default Register;