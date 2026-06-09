import { useState } from "react";
import MainLayout from "../components/Layout/MainLayout";
import {
  UserIcon,
  ShieldCheckIcon,
  BellIcon,
} from "@heroicons/react/24/outline";

export default function Settings() {
  const [photo, setPhoto] = useState("https://i.pravatar.cc/150");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const [emailNotify, setEmailNotify] = useState(true);
  const [smsNotify, setSmsNotify] = useState(false);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) setPhoto(URL.createObjectURL(file));
  };

  return (
    <MainLayout user={{ name: "Bhawana", profilePhoto: photo }}>
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-12">

        {/* PAGE HEADER */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-500 mt-1">
            Manage your profile, security, and notification preferences.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">

          {/* PROFILE CARD */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-7 space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <UserIcon className="w-6 h-6 text-indigo-600" />
              <h2 className="text-xl font-semibold text-gray-900">Profile</h2>
            </div>

            <div className="flex items-center gap-6 p-5 rounded-2xl bg-gradient-to-r from-indigo-50 to-indigo-100 border border-indigo-200/50">
              <img
                src={photo}
                className="w-24 h-24 rounded-full object-cover border-4 border-white shadow"
              />
              <div>
                <label className="cursor-pointer px-5 py-2 bg-indigo-600 text-white text-sm rounded-xl hover:opacity-90 transition">
                  Change Photo
                  <input type="file" className="hidden" onChange={handlePhotoChange} />
                </label>
                <p className="text-xs text-gray-500 mt-2">PNG or JPG • Max 2MB</p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="text-sm font-medium text-gray-700">Full Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full mt-1 p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full mt-1 p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Email</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  className="w-full mt-1 p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <button className="w-full mt-2 px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition font-semibold shadow-sm">
                Update Profile
              </button>
            </div>
          </div>

          {/* SECURITY CARD */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-7 space-y-6">
            <div className="flex items-center gap-3">
              <ShieldCheckIcon className="w-6 h-6 text-indigo-600" />
              <h2 className="text-xl font-semibold text-gray-900">Security</h2>
            </div>

            <div className="space-y-5">
              <input
                placeholder="Current Password"
                type="password"
                className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500"
              />
              <input
                placeholder="New Password"
                type="password"
                className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500"
              />
              <input
                placeholder="Confirm Password"
                type="password"
                className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500"
              />

              <button className="w-full px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition font-semibold shadow-sm">
                Change Password
              </button>
            </div>
          </div>

          {/* NOTIFICATION CARD */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-7 space-y-6 md:col-span-2">
            <div className="flex items-center gap-3">
              <BellIcon className="w-6 h-6 text-indigo-600" />
              <h2 className="text-xl font-semibold text-gray-900">Notifications</h2>
            </div>

            <div className="space-y-5">

              {/* Email Toggle */}
              <div className="flex items-center justify-between py-3 border-b">
                <div>
                  <p className="font-medium text-gray-900">Email Notifications</p>
                  <p className="text-sm text-gray-500">Receive transaction and reconciliation updates</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={emailNotify}
                    onChange={() => setEmailNotify(!emailNotify)}
                  />
                  <div className="w-12 h-6 bg-gray-300 rounded-full peer-checked:bg-indigo-600 transition-all"></div>
                  <div className="absolute left-1 top-1 h-4 w-4 bg-white rounded-full peer-checked:translate-x-6 transition-all shadow"></div>
                </label>
              </div>

              {/* SMS Toggle */}
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-gray-900">SMS Alerts</p>
                  <p className="text-sm text-gray-500">Important alerts to your mobile device</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={smsNotify}
                    onChange={() => setSmsNotify(!smsNotify)}
                  />
                  <div className="w-12 h-6 bg-gray-300 rounded-full peer-checked:bg-indigo-600 transition-all"></div>
                  <div className="absolute left-1 top-1 h-4 w-4 bg-white rounded-full peer-checked:translate-x-6 transition-all shadow"></div>
                </label>
              </div>

            </div>
          </div>

        </div>
      </div>
    </MainLayout>
  );
}
