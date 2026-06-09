import Navbar from "../components/Ui/Navbar";
import Buttonhome from "../components/Ui/Buttonhome";
import { Link, useNavigate } from "react-router-dom"; 
import { useEffect, useState } from "react";
import {
  DocumentArrowUpIcon,
  ShieldCheckIcon,
  WrenchScrewdriverIcon,
  ChartBarIcon,
  UserIcon,
  ServerStackIcon,
  PlayCircleIcon,
  BookOpenIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";

export default function LandingPage() {
  const navigate = useNavigate(); // FIX 1: Initialize the navigate hook
  const [activeMember, setActiveMember] = useState(null);
  const [index, setIndex] = useState(0);

  const team = [
    {
      name: "Ramesh Sharma",
      role: "Finance Manager",
      avatar: "https://i.pravatar.cc/300?img=14",
      short: "Oversees finance operations and approvals.",
      full: "Ramesh manages reconciliation strategy, approvals, compliance, and high-level financial decision making.",
    },
    {
      name: "Anita Koirala",
      role: "Reconciliation Officer",
      avatar: "https://i.pravatar.cc/300?img=30",
      short: "Handles daily transaction reconciliation.",
      full: "Anita is responsible for matching records, resolving mismatches, and ensuring data accuracy.",
    },
    {
      name: "Sagar Thapa",
      role: "System Administrator",
      avatar: "https://i.pravatar.cc/300?img=52",
      short: "Maintains system stability and security.",
      full: "Sagar manages servers, backups, access control, and system performance.",
    },
    {
      name: "Mina Rai",
      role: "Audit Lead",
      avatar: "https://i.pravatar.cc/300?img=65",
      short: "Ensures audit readiness and compliance.",
      full: "Mina maintains audit trails, compliance reports, and regulatory documentation.",
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % team.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [team.length]);

  return (
    <div className="relative bg-gradient-to-br from-white via-gray-50 to-indigo-50 overflow-hidden">
      <Navbar />

      {/* Background Glow */}
      <div className="absolute -top-40 -left-20 w-[32rem] h-[32rem] bg-indigo-300/40 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute top-80 right-0 w-[32rem] h-[32rem] bg-pink-300/40 rounded-full blur-[130px] animate-pulse" />

      {/* Hero Section */}
      <section className="px-6 pt-32 text-center max-w-4xl mx-auto">
        <h1 className="text-6xl font-extrabold text-gray-900">
          Welcome to FinancePro Internal Portal
        </h1>
        <p className="mt-6 text-xl text-gray-600">
          Centralized hub for reconciliation, operations, and collaboration.
        </p>
        <div className="mt-10 flex justify-center gap-6">
          {/* FIX 2: These now use the defined 'navigate' function */}
          <Buttonhome
            label="Go to Dashboard"
            variant="primary"
            onClick={() => navigate("/dashboard")}
          />
          <Buttonhome
            label="Open Reports"
            variant="secondary"
            onClick={() => navigate("/reports")}
          />
        </div>
      </section>

      {/* Quick Actions Section */}
      <section className="relative z-10 mt-32 px-6 max-w-6xl mx-auto">
        <h2 className="text-4xl font-bold text-center text-gray-900">Quick Actions</h2>
        <p className="text-center text-gray-600 mt-2">
          Get started instantly with the most common workflows.
        </p>
        <div className="mt-16 grid md:grid-cols-3 gap-10">
          {[
            { icon: DocumentArrowUpIcon, title: "Upload Bank Statement", path: "/data-upload" },
            { icon: ServerStackIcon, title: "Upload Core File", path: "/data-upload" },
            { icon: WrenchScrewdriverIcon, title: "Auto Reconciliation", path: "/auto-reconcile" },
            { icon: ChartBarIcon, title: "Manual Reconciliation", path: "/manual-recon" },
            { icon: ShieldCheckIcon, title: "Audit Logs", path: "/reports" },
            { icon: UserIcon, title: "User Management", path: "/settings" },
          ].map((a, i) => (
            <div
              key={i}
              onClick={() => navigate(a.path)} // FIX 3: Added navigation to cards
              className="cursor-pointer bg-white/90 backdrop-blur rounded-2xl p-6 shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 border border-transparent hover:border-indigo-100"
            >
              <a.icon className="w-10 h-10 text-indigo-600" />
              <h3 className="mt-4 font-semibold text-lg">{a.title}</h3>
              <p className="text-sm text-gray-500 mt-2">Click to start instantly</p>
            </div>
          ))}
        </div>
      </section>

      {/* Team Slider Section */}
      <section className="relative z-10 mt-32 px-6 max-w-xl mx-auto text-center">
        <h2 className="text-4xl font-bold text-gray-900">
          Meet Our Finance & Audit Team
        </h2>

        <div className="mt-12 bg-white/90 backdrop-blur rounded-2xl shadow-xl p-8 transition-transform hover:scale-105">
          <img
            src={team[index].avatar}
            className="w-32 h-32 rounded-full mx-auto shadow-md ring-4 ring-indigo-200"
            alt={team[index].name}
          />
          <h3 className="mt-4 text-2xl font-semibold text-gray-900">
            {team[index].name}
          </h3>
          <p className="text-indigo-600 font-medium">{team[index].role}</p>
          <p className="mt-4 text-gray-600 italic">{team[index].short}</p>

          <button
            onClick={() => setActiveMember(team[index])}
            className="mt-6 inline-flex items-center gap-2 px-6 py-2 rounded-full border border-indigo-600 text-indigo-600 font-semibold hover:bg-indigo-600 hover:text-white transition-all duration-300"
          >
            Read more →
          </button>
        </div>
      </section>

      {/* Team Detail Modal */}
      {activeMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-8 relative animate-fadeIn">
            <button
              onClick={() => setActiveMember(null)}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 text-xl"
            >
              ✕
            </button>
            <img
              src={activeMember.avatar}
              className="w-24 h-24 rounded-full mx-auto shadow-md ring-4 ring-indigo-200"
              alt={activeMember.name}
            />
            <h3 className="mt-4 text-xl font-bold text-center text-gray-900">
              {activeMember.name}
            </h3>
            <p className="text-center text-indigo-600 font-medium">
              {activeMember.role}
            </p>
            <p className="mt-6 text-gray-600 text-center leading-relaxed">
              {activeMember.full}
            </p>
            <div className="mt-8 text-center">
              <button
                onClick={() => setActiveMember(null)}
                className="px-6 py-2 rounded-full bg-indigo-600 text-white hover:bg-indigo-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resources Section */}
      <section className="relative z-10 mt-32 px-6 lg:px-8 max-w-6xl mx-auto">
        <h2 className="text-4xl font-bold text-center text-gray-900">
          Resources & Learning Center
        </h2>
        <p className="text-center text-gray-600 max-w-xl mx-auto mt-4">
          Improve your reconciliation knowledge and stay updated.
        </p>
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-10">
          {[
            {
              icon: <PlayCircleIcon className="w-10 h-10 text-indigo-500" />,
              title: "Training Videos",
              desc: "Learn workflows through step-by-step tutorials.",
            },
            {
              icon: <BookOpenIcon className="w-10 h-10 text-indigo-500" />,
              title: "Documentation & SOP",
              desc: "Access standard procedures and user guidelines.",
            },
            {
              icon: <UserGroupIcon className="w-10 h-10 text-indigo-500" />,
              title: "Help Center & FAQ",
              desc: "Find answers and troubleshoot common issues.",
            },
          ].map((r, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all border border-transparent hover:border-indigo-200"
            >
              <div className="w-12 h-12 flex items-center justify-center rounded-full bg-indigo-50">
                {r.icon}
              </div>
              <h3 className="mt-4 text-xl font-bold text-gray-900">{r.title}</h3>
              <p className="mt-2 text-gray-600">{r.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer Section */}
      <footer className="mt-32 bg-gray-900 text-gray-300 py-12">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-3 gap-12">
          <div>
            <h3 className="text-white font-bold text-xl">FinancePro</h3>
            <p className="mt-2 text-gray-400">
              Designed to simplify reconciliation & empower finance teams.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-3">Quick Links</h4>
            <ul className="space-y-2">
              <li className="cursor-pointer hover:text-white" onClick={() => navigate("/dashboard")}>Dashboard</li>
              <li className="cursor-pointer hover:text-white" onClick={() => navigate("/reports")}>Reports</li>
              <li className="cursor-pointer hover:text-white" onClick={() => navigate("/settings")}>Settings</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-3">Resources</h4>
            <ul className="space-y-2">
              <li>Training</li>
              <li>Documentation</li>
              <li>IT Helpdesk</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-700 mt-10 pt-6 text-center">
          <p className="text-gray-500 text-sm">
            © 2025 FinancePro Internal Portal. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}