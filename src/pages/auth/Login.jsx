import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import PrabhuLifeLogo from "../../assets/prabhu-life.png";

import { Eye, EyeOff, User, Lock, Shield, Zap, BarChart3 } from "lucide-react";

export default function ReconSoftLogin() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const passwordRef = useRef(null);
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  // Logic for Remember Me
  useEffect(() => {
    const savedUser = localStorage.getItem("remembered_username");
    if (savedUser) {
      setUsername(savedUser);
      setRememberMe(true);
    }
  }, []);

  const handleSignIn = async () => {
    if (!username || !password) {
      setError("Enter username and password");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const res = await axios.post(
        `${API_BASE_URL}/auth/token/`,
        {
          username: username.trim(),
          password,
        },
        {
          headers: { "Content-Type": "application/json" },
        },
      );

      if (rememberMe) {
        localStorage.setItem("remembered_username", username.trim());
      } else {
        localStorage.removeItem("remembered_username");
      }

      localStorage.setItem("access_token", res.data.access);
      localStorage.setItem("refresh_token", res.data.refresh);

      navigate("/dashboard");
    } catch (err) {
      setError("Invalid username or password");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="relative min-h-screen overflow-hidden flex bg-gradient-to-br from-[#f8fafc] via-[#eff6ff] to-[#e0e7ff]"
      style={{
        backgroundSize: "400% 400%",
        animation: "gradientMove 15s ease infinite",
      }}
    >
      {/* Refined Smaller Bubbles (Particles) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(25)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-blue-400/20 backdrop-blur-[1px]"
            style={{
              width: Math.random() * 30 + 10, // Max size 40px
              height: Math.random() * 30 + 10,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -120, 0],
              opacity: [0.2, 0.5, 0.2],
            }}
            transition={{
              duration: Math.random() * 10 + 10,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      {/* Left Branding Area */}
      <div className="flex-1 hidden lg:flex items-center justify-center relative z-10">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-white shadow-xl flex items-center justify-center mb-6">
            <span className="text-4xl font-bold text-blue-600">R</span>
          </div>
          <h1 className="text-6xl font-black text-slate-900 tracking-tighter">
            Recon<span className="text-blue-600">Soft</span>
          </h1>
          <p className="text-slate-500 text-xl mt-2 font-medium">
            Intelligent Financial Reconciliation
          </p>
        </div>
      </div>

      {/* Login Panel - Matches photo exactly */}
      <motion.div
        className="w-full lg:w-[520px] bg-white/70 backdrop-blur-2xl border-l border-slate-200 flex flex-col items-center justify-center relative z-10 shadow-2xl"
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        <div className="w-full max-w-md px-12">
          {/* Header hierarchy from photo */}
          <div className="text-center mb-10">
            <h2 className="text-4xl font-extrabold text-[#0f172a] mb-1">
              ReconSoft
            </h2>
            <p className="text-slate-500 font-semibold text-lg mb-6">
              Powered by Nexora AI
            </p>
            <div className="inline-block p-2 bg-white rounded-lg border border-slate-100 shadow-sm">
              <img
                src={PrabhuLifeLogo}
                alt="Prabhu Mahalaxmi Life"
                className="h-10 object-contain"
              />
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Username
              </label>
              <div className="relative">
                <User
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  className="w-full rounded-xl py-4 pl-12 pr-4 border border-slate-200 bg-white text-slate-900 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  ref={passwordRef}
                  type={showPassword ? "text" : "password"}
                  className="w-full rounded-xl py-4 pl-12 pr-12 border border-slate-200 bg-white text-slate-900 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center my-6">
            <label className="flex items-center gap-2 cursor-pointer group">
              {/* Circular Checkbox */}
              <div className="relative flex items-center justify-center">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="peer appearance-none w-5 h-5 rounded-full border-2 border-slate-300 checked:bg-blue-600 checked:border-blue-600 transition-all cursor-pointer"
                />
                <div className="absolute text-white opacity-0 peer-checked:opacity-100 pointer-events-none">
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
              </div>
              <span className="text-sm font-medium text-slate-600 group-hover:text-slate-900">
                Remember me
              </span>
            </label>
            <button className="text-sm font-bold text-blue-600 hover:text-blue-700">
              Forgot password?
            </button>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 text-red-600 text-xs py-3 rounded-lg text-center mb-4 font-bold border border-red-100"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={handleSignIn}
            disabled={isLoading}
            className="w-full py-4 rounded-xl bg-[#0f172a] text-white font-bold shadow-xl hover:bg-blue-600 active:scale-[0.98] transition-all flex justify-center items-center gap-3"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              "Sign In"
            )}
          </button>

          {/* Copyright Section */}
          <div className="mt-12 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
              © 2026 ReconSoft. All rights reserved.
            </p>
          </div>
        </div>
      </motion.div>

      <style jsx>{`
        @keyframes gradientMove {
          0% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
          100% {
            background-position: 0% 50%;
          }
        }
      `}</style>
    </div>
  );
}

export const isAuthenticated = () => !!localStorage.getItem("access_token");
