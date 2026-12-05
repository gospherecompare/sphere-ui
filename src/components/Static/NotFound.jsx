import React from "react";
import { Link, useLocation } from "react-router-dom";
import SEO from "../SEO";
import { toCanonicalPageUrl } from "../../utils/publicUrl";

const NotFound = () => {
  const location = useLocation();
  const path = location?.pathname || "/";
  const canonicalUrl = toCanonicalPageUrl(path);

  return (
    <>
      <SEO
        title="Page Not Found | MobilesX"
        description="The page you are looking for was not found. Explore smartphones, laptops, TVs, and trending products on MobilesX."
        url={canonicalUrl}
        robots="noindex, follow"
      />

      <style>{`
        .nf-orb {
          position: absolute;
          border-radius: 9999px;
          filter: blur(65px);
          pointer-events: none;
          animation: nf-float 9s ease-in-out infinite;
        }

        .nf-orb-one {
          width: 260px;
          height: 260px;
          top: 8%;
          left: 8%;
          background: rgba(53, 185, 245, 0.16);
        }

        .nf-orb-two {
          width: 300px;
          height: 300px;
          right: 5%;
          bottom: 5%;
          background: rgba(99, 102, 241, 0.13);
          animation-delay: -4s;
        }

        .nf-number {
          background: linear-gradient(
            120deg,
            #1456f0 5%,
            #35b9f5 48%,
            #8b5cf6 95%
          );
          background-size: 200% auto;
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: nf-gradient 5s ease-in-out infinite;
          letter-spacing: -0.09em;
        }

        .nf-icon-ring {
          animation: nf-float 4s ease-in-out infinite;
        }

        .nf-dot {
          animation: nf-pulse 2s ease-in-out infinite;
        }

        .nf-dot:nth-child(2) {
          animation-delay: 0.4s;
        }

        .nf-dot:nth-child(3) {
          animation-delay: 0.8s;
        }

        .nf-primary {
          background: linear-gradient(110deg, #1456f0, #35b9f5);
          background-size: 180% auto;
          transition: background-position 0.4s ease,
                      transform 0.25s ease;
        }

        .nf-primary:hover {
          background-position: right center;
          transform: translateY(-3px);
        }

        .nf-secondary {
          transition: background-color 0.25s ease,
                      transform 0.25s ease;
        }

        .nf-secondary:hover {
          transform: translateY(-3px);
        }

        .nf-content {
          animation: nf-enter 0.8s cubic-bezier(.2,.8,.2,1) both;
        }

        @keyframes nf-float {
          0%, 100% { transform: translate3d(0, 0, 0); }
          50% { transform: translate3d(0, -18px, 0); }
        }

        @keyframes nf-gradient {
          0%, 100% { background-position: 0% center; }
          50% { background-position: 100% center; }
        }

        @keyframes nf-pulse {
          0%, 100% { opacity: 0.35; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); }
        }

        @keyframes nf-enter {
          from {
            opacity: 0;
            transform: translateY(22px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .nf-orb,
          .nf-number,
          .nf-icon-ring,
          .nf-dot,
          .nf-content {
            animation: none !important;
          }

          .nf-primary,
          .nf-secondary {
            transition: none !important;
          }
        }
      `}</style>

      <main className="relative isolate flex min-h-[72vh] w-full items-center justify-center overflow-hidden bg-white px-5 py-16 sm:min-h-[78vh]">
        {" "}
        {/* Animated background */}
        <div className="nf-content relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
          {/* Decorative icon */}
          <div
            className="nf-icon-ring mb-7 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50/90"
            aria-hidden="true"
          >
            <svg viewBox="0 0 48 48" className="h-8 w-8" fill="none">
              <path
                d="M15 9H29L37 17V37H15V9Z"
                stroke="#1456F0"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path
                d="M29 9V17H37"
                stroke="#35B9F5"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path
                d="M21 25L25 29M25 25L21 29"
                stroke="#1456F0"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Status */}
          <div className="mb-4 flex items-center gap-2">
            <span className="nf-dot h-2 w-2 rounded-full bg-blue-600" />
            <span className="nf-dot h-2 w-2 rounded-full bg-sky-400" />
            <span className="nf-dot h-2 w-2 rounded-full bg-violet-400" />

            <span className="ml-2 text-xs font-bold uppercase tracking-[0.24em] text-slate-500">
              Page Not Found
            </span>
          </div>

          {/* Animated 404 */}
          <h1
            className="nf-number select-none text-[108px] font-black leading-none sm:text-[150px] md:text-[180px]"
            aria-label="Error 404"
          >
            404
          </h1>

          {/* Heading */}
          <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Looks like you're lost.
          </h2>

          <p className="mt-4 max-w-lg text-sm leading-7 text-slate-500 sm:text-base">
            The page you're looking for doesn't exist or may have been moved.
            Let's get you back to discovering something interesting.
          </p>

          {/* Actions */}
          <div className="mt-9 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            <Link
              to="/"
              className="nf-primary inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-white sm:w-auto"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                <path
                  d="M3 10.5L12 3L21 10.5V20H14V14H10V20H3V10.5Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
              Back to Home
            </Link>

            <Link
              to="/smartphones/directory/all-models/list"
              className="nf-secondary inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-slate-100 px-7 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200 sm:w-auto"
            >
              Explore Smartphones
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                <path
                  d="M5 12H19M12 5L19 12L12 19"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>

          {/* Branding */}
          <p className="mt-12 text-xs font-medium tracking-wide text-slate-400">
            Discover more with{" "}
            <span className="font-bold text-blue-600">MobilesX</span>
          </p>
        </div>
      </main>
    </>
  );
};

export default NotFound;
