import React, { useState } from 'react';
import { BadgeCheck, QrCode, RotateCw, ShieldCheck, Sparkles } from 'lucide-react';
import type { CampusUser, College } from '../../types/campus';
import { SmartImage } from './SmartImage';

interface HolographicIdCard3DProps {
  user: CampusUser;
  college: College;
  connectionsCount: number;
}

/**
 * Interactive 3D flippable spatial student pass showing public academic credentials
 * and XP telemetry (no private phone numbers or uploaded ID documents are rendered).
 */
export const HolographicIdCard3D: React.FC<HolographicIdCard3DProps> = ({
  user,
  college,
  connectionsCount,
}) => {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="perspective-1200 w-full">
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-pressed={flipped}
        aria-label={flipped ? 'Show front of 3D Campus Pass' : 'Flip 3D Campus Pass for verification seal'}
        className="group relative block h-52 w-full text-left focus-visible:outline-none"
      >
        <div
          style={{
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="preserve-3d relative h-full w-full rounded-3xl"
        >
          {/* Front Face */}
          <div className="backface-hidden glass-3d absolute inset-0 flex flex-col justify-between overflow-hidden rounded-3xl border border-cyan-400/25 p-5">
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gradient-to-br ${user.coverGradient} opacity-25 blur-2xl`}
            />
            <div className="relative flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="ig-story-ring rounded-full p-[2px]">
                  <SmartImage
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="h-12 w-12 rounded-full object-cover ring-2 ring-[#070a14]"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display text-base font-bold text-white">{user.fullName}</h3>
                    {user.verified && <BadgeCheck className="h-4 w-4 text-cyan-400" />}
                  </div>
                  <p className="font-mono text-[11px] text-cyan-300">@{user.handle}</p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-200">
                <RotateCw className="h-3 w-3 text-cyan-300 transition-transform duration-300 group-hover:rotate-90" />
                FLIP 3D
              </span>
            </div>

            <div className="relative grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-slate-950/65 px-3 py-2.5 text-center">
              <div>
                <p className="font-mono text-xs font-bold text-white">{college.code}</p>
                <p className="text-[10px] text-slate-400">Campus</p>
              </div>
              <div>
                <p className="font-mono text-xs font-bold text-cyan-300">LVL {user.level}</p>
                <p className="text-[10px] text-slate-400">{user.xp} XP</p>
              </div>
              <div>
                <p className="font-mono text-xs font-bold text-fuchsia-300">{connectionsCount}</p>
                <p className="text-[10px] text-slate-400">Network</p>
              </div>
            </div>

            <div className="relative flex items-center justify-between text-[11px] text-slate-300">
              <span>
                {user.department}
                {user.academicYear ? ` • ${user.academicYear}` : ''}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                {user.verificationStatus === 'approved' ? 'Verified Pass' : 'Pending Review'}
              </span>
            </div>
          </div>

          {/* Back Face */}
          <div
            style={{ transform: 'rotateY(180deg)' }}
            className="backface-hidden glass-3d absolute inset-0 flex flex-col justify-between overflow-hidden rounded-3xl border border-fuchsia-400/30 p-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                <span className="font-display text-xs font-bold uppercase tracking-wider text-white">
                  CampusVerse Digital Seal
                </span>
              </div>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                {college.domain}
              </span>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-slate-950/75 p-3">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                <QrCode className="h-10 w-10" />
              </div>
              <div className="min-w-0 flex-1 space-y-1 text-xs">
                <p className="font-semibold text-white">{college.name}</p>
                <p className="font-mono text-[11px] text-slate-300">
                  ROLL: {user.rollNumber || 'MEMBER-PASS'} • SEC {user.section || 'A'}
                </p>
                <p className="text-[10px] text-slate-400">
                  Private ID & selfie documents remain isolated in Admin Vault.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>Role: {user.role.replace('_', ' ').toUpperCase()}</span>
              <span className="font-mono text-cyan-300">CLICK TO FLIP BACK</span>
            </div>
          </div>
        </div>
      </button>
    </div>
  );
};
