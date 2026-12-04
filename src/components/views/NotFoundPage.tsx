import React from 'react';
import { Compass, Home, Rocket, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="mx-auto flex max-w-xl flex-col items-center justify-center py-12 text-center"
    >
      <div className="glass-3d w-full space-y-5 rounded-3xl border border-cyan-400/25 p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/35 bg-fuchsia-500/15 px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider text-fuchsia-200">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          404 • Route Not Found
        </span>
        <h1 id="not-found-heading" className="font-display text-3xl font-extrabold text-white">
          This campus coordinate does not exist
        </h1>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-300">
          The link you opened may have moved or is not part of the CampusVerse network. Jump back into the verified feed or explore the live Hackathon 3D Hub.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/feed"
            className="ig-btn-gradient inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-bold text-white"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Back to Campus Feed
          </Link>
          <Link
            to="/hackathon"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-cyan-400/35 bg-cyan-500/15 px-5 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
          >
            <Rocket className="h-4 w-4" aria-hidden="true" />
            Open Hackathon 3D
          </Link>
          <Link
            to="/login"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Sign In
          </Link>
        </div>
      </div>
    </section>
  );
};

export default NotFoundPage;
