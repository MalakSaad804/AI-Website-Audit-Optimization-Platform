import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  UserRound,
  ShieldCheck,
  LockKeyhole,
  Mail,
  CalendarDays,
  Clock3,
  Save,
  Eye,
  EyeOff,
  LoaderCircle,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Settings2,
  LogOut,
  KeyRound,
  Fingerprint,
} from "lucide-react";

import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";

import settingsApi, {
  getSettingsErrorMessage,
  isSettingsRequestCancelled,
} from "../api/settingsApi";

import type {
  SettingsUser,
  ChangePasswordData,
} from "../api/settingsApi";

// ==========================================
// Configuration
// ==========================================

const emptyPasswords: ChangePasswordData = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const inputClass =
  "min-h-12 w-full rounded-xl border border-slate-700 bg-[#07101f] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500 disabled:opacity-60";

// ==========================================
// Helpers
// ==========================================

function formatDate(value?: string | null) {
  if (!value) return "Unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

// ==========================================
// Password Input Component
// ==========================================

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  autoComplete: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

function PasswordInput({
  id,
  label,
  value,
  autoComplete,
  disabled,
  onChange,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-slate-300"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          disabled={disabled}
          required
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder={label}
          className={`${inputClass} pr-14`}
        />

        <button
          type="button"
          aria-label={
            visible ? `Hide ${label}` : `Show ${label}`
          }
          onClick={() => setVisible(!visible)}
          className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-slate-400 hover:text-white"
        >
          {visible ? (
            <EyeOff size={18} />
          ) : (
            <Eye size={18} />
          )}
        </button>
      </div>
    </div>
  );
}

// ==========================================
// Main Settings Page
// ==========================================

export default function Settings() {
  const navigate = useNavigate();

  const { user, updateUser, logout } = useAuth();

  const systemReducedMotion = useReducedMotion();

  const [account, setAccount] =
    useState<SettingsUser | null>(null);

  const [name, setName] = useState("");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const [savingProfile, setSavingProfile] =
    useState(false);

  const [savingPassword, setSavingPassword] =
    useState(false);

  const [profileError, setProfileError] =
    useState("");

  const [profileSuccess, setProfileSuccess] =
    useState("");

  const [passwordError, setPasswordError] =
    useState("");

  const [passwordSuccess, setPasswordSuccess] =
    useState("");

  const [passwords, setPasswords] =
    useState<ChangePasswordData>(emptyPasswords);

  const [reduceAnimations, setReduceAnimations] =
    useState(() => {
      try {
        return localStorage.getItem(
          "auditAISettingsReduceMotion"
        ) === "true";
      } catch {
        return false;
      }
    });

  const mounted = useRef(false);

  const profileLock = useRef(false);

  const passwordLock = useRef(false);

  const reducedMotion =
    reduceAnimations || Boolean(systemReducedMotion);

  const busy = savingProfile || savingPassword;

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  // ========================================
  // Load Account Information
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const loadSettings = async () => {
      setLoading(true);
      setError("");

      try {
        const response =
          await settingsApi.getSettings(
            controller.signal
          );

        if (controller.signal.aborted) return;

        if (!response.success || !response.user) {
          throw new Error(
            "Account information unavailable."
          );
        }

        setAccount(response.user);
        setName(response.user.name);
      } catch (err) {
        if (
          controller.signal.aborted ||
          isSettingsRequestCancelled(err)
        ) {
          return;
        }

        setError(getSettingsErrorMessage(err));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadSettings();

    return () => controller.abort();
  }, [refreshKey, user?._id]);

  // ========================================
  // Save Profile
  // ========================================

  const handleSaveProfile = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (
      profileLock.current ||
      passwordLock.current ||
      !account
    ) {
      return;
    }

    setProfileError("");
    setProfileSuccess("");

    const normalizedName = name.trim();

    if (
      normalizedName.length < 2 ||
      normalizedName.length > 100
    ) {
      setProfileError(
        "Name must contain between 2 and 100 characters."
      );
      return;
    }

    if (normalizedName === account.name) {
      setProfileError("No profile changes to save.");
      return;
    }

    profileLock.current = true;
    setSavingProfile(true);

    try {
      const response =
        await settingsApi.updateProfile(normalizedName);

      if (!response.success || !response.user) {
        throw new Error("Profile update failed.");
      }

      // Synchronize Navbar and Sidebar
      updateUser(response.user);

      if (!mounted.current) return;

      setAccount(response.user);
      setName(response.user.name);

      setProfileSuccess(
        "Your profile has been updated successfully."
      );

      toast.success("Profile updated successfully!");
    } catch (err) {
      if (!mounted.current) return;

      const message = getSettingsErrorMessage(err);

      setProfileError(message);
      toast.error(message);
    } finally {
      profileLock.current = false;

      if (mounted.current) {
        setSavingProfile(false);
      }
    }
  };

  // ========================================
  // Change Password
  // ========================================

  const handleChangePassword = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (
      passwordLock.current ||
      profileLock.current
    ) {
      return;
    }

    setPasswordError("");
    setPasswordSuccess("");

    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = passwords;

    if (
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      setPasswordError(
        "Please complete all password fields."
      );
      return;
    }

    const encoder = new TextEncoder();

    if (
      encoder.encode(currentPassword).length > 72 ||
      newPassword.length < 8 ||
      encoder.encode(newPassword).length > 72
    ) {
      setPasswordError(
        "Use a valid current password and a new password of at least 8 characters and at most 72 bytes."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(
        "New passwords do not match."
      );
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "Choose a different new password."
      );
      return;
    }

    passwordLock.current = true;
    setSavingPassword(true);

    try {
      const response =
        await settingsApi.changePassword(passwords);

      if (!response.success) {
        throw new Error("Password update failed.");
      }

      if (!mounted.current) return;

      setPasswords({ ...emptyPasswords });

      setPasswordSuccess(
        "Password changed successfully."
      );

      toast.success("Password changed successfully!");
    } catch (err) {
      if (!mounted.current) return;

      const message = getSettingsErrorMessage(err);

      setPasswordError(message);
      toast.error(message);
    } finally {
      passwordLock.current = false;

      if (mounted.current) {
        setSavingPassword(false);
      }
    }
  };

  // ========================================
  // Local Preferences
  // ========================================

  const toggleAnimations = () => {
    const nextValue = !reduceAnimations;

    try {
      localStorage.setItem(
        "auditAISettingsReduceMotion",
        String(nextValue)
      );

      setReduceAnimations(nextValue);

      toast.success("Preference saved!");
    } catch {
      setReduceAnimations(nextValue);

      toast.error(
        "Preference applied, but browser storage is unavailable."
      );
    }
  };

  const handleLogout = () => {
    if (busy) return;

    if (!window.confirm("Sign out of your account?")) {
      return;
    }

    logout();

    navigate("/login", { replace: true });
  };

  // ========================================
  // Loading State
  // ========================================

  if (loading) {
    return (
      <section className="premium-card flex min-h-80 flex-col items-center justify-center rounded-2xl p-8">
        <LoaderCircle
          size={42}
          className="animate-spin text-blue-400"
        />

        <h2 className="mt-4 font-semibold text-white">
          Loading Account Settings
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          Retrieving your account information...
        </p>
      </section>
    );
  }

  // ========================================
  // Error State
  // ========================================

  if (error || !account) {
    return (
      <section
        role="alert"
        className="premium-card flex min-h-72 flex-col items-center justify-center rounded-2xl p-8 text-center"
      >
        <AlertCircle
          size={42}
          className="text-red-400"
        />

        <h2 className="mt-4 text-xl font-semibold text-white">
          Unable to Load Settings
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          {error || "Account information unavailable."}
        </p>

        <button
          type="button"
          onClick={() =>
            setRefreshKey((previous) => previous + 1)
          }
          className="mt-5 flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm text-white hover:bg-blue-500"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </section>
    );
  }

  // ========================================
  // Main UI
  // ========================================

  return (
    <div className="min-w-0 space-y-6">

      {/* Header */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Account Settings
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Manage your profile, password and preferences.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            setRefreshKey((previous) => previous + 1)
          }
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 text-sm text-slate-200 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* Account Hero */}

      <motion.section
        initial={
          reducedMotion ? false : { opacity: 0, y: 12 }
        }
        animate={{ opacity: 1, y: 0 }}
        className="premium-hero relative overflow-hidden rounded-2xl border border-blue-500/20 p-5 sm:p-8"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

          <div className="flex min-w-0 flex-col items-start gap-5 sm:flex-row sm:items-center">

            <div className="relative shrink-0">
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-blue-400/30 bg-blue-600/20 text-3xl font-bold text-blue-300 shadow-xl shadow-blue-500/10">
                {getInitials(account.name)}
              </div>

              <div className="absolute -bottom-2 -right-2 rounded-full border-4 border-[#0b1427] bg-emerald-500 p-1.5">
                <CheckCircle2
                  size={17}
                  className="text-white"
                />
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-widest text-blue-400">
                Personal Workspace
              </p>

              <h2 className="mt-2 break-words text-2xl font-bold text-white sm:text-3xl">
                {account.name}
              </h2>

              <p className="mt-2 break-all text-sm text-slate-400">
                {account.email}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs capitalize text-blue-300">
                  {account.role} Account
                </span>

                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                  {account.isActive
                    ? "Active Account"
                    : "Inactive Account"}
                </span>
              </div>
            </div>
          </div>

          <div className="hidden shrink-0 lg:block">
            <div className="relative flex h-36 w-36 items-center justify-center rounded-full border border-blue-400/20 bg-blue-500/5">

              <motion.div
                aria-hidden="true"
                animate={
                  reducedMotion
                    ? { rotate: 0 }
                    : { rotate: 360 }
                }
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 25,
                        repeat: Infinity,
                        ease: "linear",
                      }
                }
                className="absolute inset-3 rounded-full border border-dashed border-blue-400/30"
              />

              <Fingerprint
                size={65}
                strokeWidth={1}
                className="text-blue-400"
              />
            </div>
          </div>

        </div>
      </motion.section>

      {/* Account Information */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        <div className="premium-card rounded-2xl p-5">
          <CalendarDays
            size={23}
            className="text-blue-400"
          />

          <p className="mt-3 text-xs text-slate-400">
            Member Since
          </p>

          <p className="mt-2 text-sm font-semibold text-white">
            {formatDate(account.createdAt)}
          </p>
        </div>

        <div className="premium-card rounded-2xl p-5">
          <Clock3
            size={23}
            className="text-cyan-400"
          />

          <p className="mt-3 text-xs text-slate-400">
            Last Login
          </p>

          <p className="mt-2 text-sm font-semibold text-white">
            {formatDate(account.lastLogin)}
          </p>
        </div>

        <div className="premium-card rounded-2xl p-5">
          <ShieldCheck
            size={23}
            className="text-emerald-400"
          />

          <p className="mt-3 text-xs text-slate-400">
            Account Status
          </p>

          <p className="mt-2 font-semibold text-emerald-400">
            {account.isActive ? "Active" : "Inactive"}
          </p>
        </div>

      </div>

      {/* Profile and Password */}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">

        {/* Profile Form */}

        <motion.section
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 12 }
          }
          animate={{ opacity: 1, y: 0 }}
          className="premium-card min-w-0 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/10 p-3">
              <UserRound
                size={24}
                className="text-blue-400"
              />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-white">
                Personal Information
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Update your account profile.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSaveProfile}
            className="mt-6 space-y-5"
          >

            <div>
              <label
                htmlFor="profile-name"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Full Name
              </label>

              <input
                id="profile-name"
                type="text"
                autoComplete="name"
                value={name}
                required
                minLength={2}
                maxLength={100}
                disabled={busy}
                onChange={(event) => {
                  setName(event.target.value);
                  setProfileError("");
                  setProfileSuccess("");
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Email Address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  id="profile-email"
                  type="email"
                  value={account.email}
                  readOnly
                  className={`${inputClass} pl-10 pr-10 text-slate-400`}
                />

                <LockKeyhole
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                />
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Email changes are currently unavailable.
              </p>
            </div>

            <div>
              <label
                htmlFor="profile-role"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Account Role
              </label>

              <input
                id="profile-role"
                value={account.role}
                readOnly
                className={`${inputClass} capitalize`}
              />
            </div>

            {profileError && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300"
              >
                {profileError}
              </div>
            )}

            {profileSuccess && (
              <div
                role="status"
                className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300"
              >
                {profileSuccess}
              </div>
            )}

            <div className="flex flex-wrap gap-3">

              <button
                type="submit"
                disabled={
                  busy ||
                  name.trim() === account.name
                }
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingProfile ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <Save size={17} />
                )}

                {savingProfile
                  ? "Saving..."
                  : "Save Changes"}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setName(account.name);
                  setProfileError("");
                  setProfileSuccess("");
                }}
                className="min-h-11 rounded-xl border border-slate-700 px-4 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
              >
                Reset
              </button>

            </div>
          </form>
        </motion.section>

        {/* Password Form */}

        <motion.section
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 12 }
          }
          animate={{ opacity: 1, y: 0 }}
          className="premium-card min-w-0 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/10 p-3">
              <KeyRound
                size={24}
                className="text-emerald-400"
              />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-white">
                Password & Security
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Manage your account password.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleChangePassword}
            className="mt-6 space-y-5"
          >
            <PasswordInput
              id="current-password"
              label="Current Password"
              autoComplete="current-password"
              value={passwords.currentPassword}
              disabled={busy}
              onChange={(value) =>
                setPasswords((previous) => ({
                  ...previous,
                  currentPassword: value,
                }))
              }
            />

            <PasswordInput
              id="new-password"
              label="New Password"
              autoComplete="new-password"
              value={passwords.newPassword}
              disabled={busy}
              onChange={(value) =>
                setPasswords((previous) => ({
                  ...previous,
                  newPassword: value,
                }))
              }
            />

            <PasswordInput
              id="confirm-password"
              label="Confirm New Password"
              autoComplete="new-password"
              value={passwords.confirmPassword}
              disabled={busy}
              onChange={(value) =>
                setPasswords((previous) => ({
                  ...previous,
                  confirmPassword: value,
                }))
              }
            />

            <div className="rounded-xl border border-blue-500/10 bg-blue-500/5 p-3">
              <p className="text-xs leading-relaxed text-slate-400">
                Use at least 8 characters and a unique
                password. Passwords must not exceed
                72 UTF-8 bytes.
              </p>
            </div>

            {passwordError && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300"
              >
                {passwordError}
              </div>
            )}

            {passwordSuccess && (
              <div
                role="status"
                className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300"
              >
                {passwordSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {savingPassword ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <LockKeyhole size={17} />
              )}

              {savingPassword
                ? "Updating Password..."
                : "Update Password"}
            </button>

            <p className="text-xs leading-relaxed text-slate-500">
              Changing your password does not currently
              revoke existing login sessions.
            </p>

          </form>
        </motion.section>

      </div>

      {/* Preferences */}

      <section className="premium-card rounded-2xl p-5 sm:p-6">

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-500/10 p-3">
            <Settings2
              size={24}
              className="text-violet-400"
            />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">
              Preferences
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Customize your Settings page experience.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-slate-700/50 bg-[#07101f] p-4">

          <div className="min-w-0">
            <h3 className="text-sm font-medium text-white">
              Reduce Animations
            </h3>

            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Reduce decorative animations on this page.
              Saved locally in this browser.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-label="Reduce Settings page animations"
            aria-checked={reduceAnimations}
            onClick={toggleAnimations}
            className={`relative h-11 w-14 shrink-0 rounded-full transition-colors ${
              reduceAnimations
                ? "bg-blue-600"
                : "bg-slate-700"
            }`}
          >
            <span
              className={`absolute top-2 h-7 w-7 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${
                reduceAnimations
                  ? "translate-x-0"
                  : "-translate-x-6"
              }`}
            />
          </button>

        </div>

        <p className="mt-3 text-xs text-slate-500">
          System reduced-motion preferences are also respected
          by the decorative Settings animations.
        </p>

      </section>

      {/* Current Session */}

      <section className="premium-card rounded-2xl border border-red-500/10 p-5 sm:p-6">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-red-500/10 p-3">
              <LogOut
                size={24}
                className="text-red-400"
              />
            </div>

            <div>
              <h2 className="font-semibold text-white">
                Current Session
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Sign out from this browser session.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleLogout}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50"
          >
            <LogOut size={17} />
            Sign Out
          </button>

        </div>
      </section>

    </div>
  );
}