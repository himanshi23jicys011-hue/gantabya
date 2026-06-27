import { Link } from 'react-router-dom';
import {
  FaEnvelope,
  FaFileContract,
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaCheckCircle,
  FaBus,
} from 'react-icons/fa';
import { APP_NAME } from '../config';

const businessDetails: { label: string; value: string }[] = [
  { label: 'Registered Business Name', value: 'Go Gantabya Yatra' },
  { label: 'Company Registration Number', value: '391216' },
  { label: 'Registration Date (Nepali)', value: '2083/01/21' },
  { label: 'Letter Number', value: '82/83' },
  { label: 'Office', value: 'Kathmandu, Nepal' },
  { label: 'Contact', value: 'contact@gogantabya.com' },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-gradient-to-b from-gray-900 to-gray-800 text-gray-300">
      {/* Top: brand + contact + links */}
      <div className="max-w-7xl mx-auto px-6 py-10 lg:py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/buslogo.jpg"
                alt={APP_NAME}
                className="h-12 w-12 rounded-full object-cover ring-2 ring-indigo-500/40"
              />
              <div>
                <h2 className="text-xl font-bold text-white leading-tight">{APP_NAME}</h2>
                <p className="text-xs text-indigo-300 flex items-center gap-1.5">
                  <FaBus className="text-[10px]" /> Your Journey Partner
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-gray-400 max-w-xs">
              Book bus tickets across Nepal with ease — safe, reliable, and right on time.
            </p>
          </div>

          {/* Get in touch */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Get in Touch
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href="https://mail.google.com/mail/?view=cm&to=contact@gogantabya.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-3 hover:text-white transition-colors"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-700/60 text-indigo-300 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <FaEnvelope className="text-xs" />
                  </span>
                  contact@gogantabya.com
                </a>
              </li>
              <li>
                <a
                  href="tel:+9779712099866"
                  className="group flex items-center gap-3 hover:text-white transition-colors"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-700/60 text-indigo-300 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <FaPhoneAlt className="text-xs" />
                  </span>
                  +977 9712099866
                </a>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-700/60 text-indigo-300">
                  <FaMapMarkerAlt className="text-xs" />
                </span>
                Sundhara, Kathmandu, Nepal
              </li>
            </ul>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Quick Links
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  to="/home"
                  className="inline-flex items-center gap-2 hover:text-white transition-colors"
                >
                  <FaBus className="text-xs text-indigo-300" /> Search Buses
                </Link>
              </li>
              <li>
                <Link
                  to="/terms-and-conditions"
                  className="inline-flex items-center gap-2 hover:text-white transition-colors"
                >
                  <FaFileContract className="text-xs text-indigo-300" /> Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Verified Business Details */}
      <div className="border-t border-gray-700/70">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center gap-2 mb-5">
            <FaCheckCircle className="text-green-400 text-lg" />
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Verified Business Details
            </h3>
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {businessDetails.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-gray-700/60 bg-gray-800/50 px-4 py-3"
              >
                <dt className="text-[11px] uppercase tracking-wide text-gray-500">
                  {item.label}
                </dt>
                <dd className="mt-1 text-sm font-medium text-gray-100 break-words">
                  {item.label === 'Contact' ? (
                    <a
                      href="mailto:contact@gogantabya.com"
                      className="text-indigo-300 hover:text-white transition-colors"
                    >
                      {item.value}
                    </a>
                  ) : (
                    item.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gray-700/70">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-gray-500">
            &copy; {year} {APP_NAME}. All rights reserved.
          </p>
          <p className="text-xs text-gray-500">Safe journeys across Nepal 🇳🇵</p>
        </div>
      </div>
    </footer>
  );
}
