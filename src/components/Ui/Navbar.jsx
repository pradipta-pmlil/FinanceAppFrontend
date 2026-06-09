import { useState } from "react";
import { Dialog } from "@headlessui/react";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import Buttonhome from "./Buttonhome";
import { useNavigate } from "react-router-dom";

const navigation = [
  { name: "Home", href: "/" },
  { name: "About", href: "#" },
  { name: "Company", href: "#" },
  { name: "Membership", href: "#" },
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="absolute inset-x-0 top-0 z-50">
      <nav className="flex items-center justify-between p-6 lg:px-8">
        {/* Logo */}
        <a href="/" className="flex items-center">
          <img
            src="https://tailwindcss.com/plus-assets/img/logos/mark.svg?color=indigo&shade=600"
            className="h-8 w-auto"
            alt="Logo"
          />
          <span className="ml-2 font-bold text-xl text-gray-900">
            ReconSoft
          </span>
        </a>

        {/* Desktop Nav */}
        <div className="hidden lg:flex lg:gap-x-12">
          {navigation.map((item) => (
            <a
              key={item.name}
              href={item.href}
              className="text-gray-900 font-medium hover:text-indigo-600 transition-colors duration-300"
            >
              {item.name}
            </a>
          ))}
        </div>

        {/* Desktop Login Button */}
        <div className="hidden lg:flex">
          <Buttonhome
            label="Log in"
            variant="primary"
            onClick={() => navigate("/login")}
          />
        </div>

        {/* Mobile Burger */}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden p-2 text-gray-900"
        >
          <Bars3Icon className="h-6 w-6" />
        </button>
      </nav>

      {/* Mobile Menu */}
      <Dialog open={mobileMenuOpen} onClose={setMobileMenuOpen} className="lg:hidden">
        <div className="fixed inset-0 z-50 bg-white p-6">
          <Dialog.Panel>
            <div className="flex items-center justify-between">
              <a href="/" className="flex items-center">
                <img
                  src="https://tailwindcss.com/plus-assets/img/logos/mark.svg?color=indigo&shade=600"
                  className="h-8 w-auto"
                  alt="Logo"
                />
                <span className="ml-2 font-bold text-xl">
                  ReconSoft
                </span>
              </a>

              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-gray-900"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {navigation.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  className="block text-gray-900 font-medium py-2 hover:text-indigo-600 transition-colors duration-300"
                >
                  {item.name}
                </a>
              ))}

              <Buttonhome
                label="Log in"
                variant="primary"
                onClick={() => {
                  navigate("/login");
                  setMobileMenuOpen(false);
                }}
                className="w-full"
              />
            </div>
          </Dialog.Panel>
        </div>
      </Dialog>
    </header>
  );
}
