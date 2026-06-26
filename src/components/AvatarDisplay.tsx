import React from 'react';

interface AvatarDisplayProps {
  type: string; // 'animated_male' | 'animated_female' | 'custom' | 'gradient'
  customUrl?: string; // base64 or photo URL
  gradientColor?: string; // red, blue, emerald, purple, amber, slate
  initials: string;
  className?: string;
}

const AVATAR_GRADIENTS: Record<string, string> = {
  red: 'bg-gradient-to-br from-red-500 to-rose-900',
  blue: 'bg-gradient-to-br from-blue-500 to-indigo-900',
  emerald: 'bg-gradient-to-br from-emerald-500 to-teal-900',
  purple: 'bg-gradient-to-br from-purple-500 to-fuchsia-900',
  amber: 'bg-gradient-to-br from-amber-500 to-orange-900',
  slate: 'bg-gradient-to-br from-slate-500 to-slate-900',
};

export default function AvatarDisplay({
  type,
  customUrl,
  gradientColor = 'red',
  initials,
  className = 'w-16 h-16 rounded-2xl',
}: AvatarDisplayProps) {
  
  // Custom image upload
  if (type === 'custom' && customUrl) {
    return (
      <div className={`${className} overflow-hidden shadow-lg border border-slate-200 bg-slate-100 flex items-center justify-center`}>
        <img
          src={customUrl}
          alt="User Profile"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  // Animated Male Avatar
  if (type === 'animated_male') {
    return (
      <div className={`${className} overflow-hidden shadow-lg border border-slate-800 bg-slate-950 flex items-center justify-center`}>
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <style>{`
            @keyframes bobMale {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(-2.5px); }
            }
            @keyframes blinkMale {
              0%, 90%, 100% { transform: scaleY(1); }
              95% { transform: scaleY(0.1); }
            }
            .bob-male { animation: bobMale 4s ease-in-out infinite; }
            .blink-male { animation: blinkMale 4.5s ease-in-out infinite; transform-origin: 50% 40px; }
          `}</style>
          <g className="bob-male">
            {/* Body */}
            <path d="M20,90 C20,74 32,62 50,62 C68,62 80,74 80,90 Z" fill="#ef4444" />
            {/* Shirt collar */}
            <path d="M45,62 L50,69 L55,62" stroke="#ffffff" strokeWidth="2.5" fill="none" />
            {/* Face/Head */}
            <circle cx="50" cy="40" r="18" fill="#ffedd5" />
            {/* Male Hair */}
            <path d="M30,36 C28,22 45,16 68,26 C68,26 68,20 50,18 C32,20 30,36 30,36 Z" fill="#1e293b" />
            {/* Blinking Eyes */}
            <g className="blink-male">
              <circle cx="43" cy="38" r="2.5" fill="#1e293b" />
              <circle cx="57" cy="38" r="2.5" fill="#1e293b" />
            </g>
            {/* Reader Glasses */}
            <path d="M36,38 L48,38 M52,38 L64,38" stroke="#334155" strokeWidth="1.5" />
            <circle cx="43" cy="38" r="5" stroke="#334155" strokeWidth="1.5" fill="none" />
            <circle cx="57" cy="38" r="5" stroke="#334155" strokeWidth="1.5" fill="none" />
            {/* Happy Smile */}
            <path d="M46,49 Q50,53 54,49" stroke="#1e293b" strokeWidth="1.5" fill="none" />
          </g>
        </svg>
      </div>
    );
  }

  // Animated Female Avatar
  if (type === 'animated_female') {
    return (
      <div className={`${className} overflow-hidden shadow-lg border border-slate-800 bg-slate-950 flex items-center justify-center`}>
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <style>{`
            @keyframes bobFemale {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(-2.5px); }
            }
            @keyframes blinkFemale {
              0%, 92%, 100% { transform: scaleY(1); }
              96% { transform: scaleY(0.1); }
            }
            .bob-female { animation: bobFemale 3.8s ease-in-out infinite; }
            .blink-female { animation: blinkFemale 4.8s ease-in-out infinite; transform-origin: 50% 40px; }
          `}</style>
          <g className="bob-female">
            {/* Body */}
            <path d="M20,90 C20,74 32,63 50,63 C68,63 80,74 80,90 Z" fill="#3b82f6" />
            {/* Necklace */}
            <circle cx="50" cy="65" r="3" fill="#fbbf24" />
            {/* Face/Head */}
            <circle cx="50" cy="40" r="18" fill="#fbcfe8" />
            {/* Styled Hair */}
            <path d="M30,45 C26,22 45,16 68,20 C72,26 71,46 68,50 C64,46 64,28 50,26 C36,28 36,45 30,45 Z" fill="#78350f" />
            {/* Blinking Eyes */}
            <g className="blink-female">
              <circle cx="43" cy="40" r="2.5" fill="#1e293b" />
              <circle cx="57" cy="40" r="2.5" fill="#1e293b" />
            </g>
            {/* Glasses */}
            <circle cx="43" cy="40" r="5" stroke="#ef4444" strokeWidth="1.5" fill="none" />
            <circle cx="57" cy="40" r="5" stroke="#ef4444" strokeWidth="1.5" fill="none" />
            <path d="M48,40 L52,40" stroke="#ef4444" strokeWidth="1.5" />
            {/* Red Cheeks */}
            <circle cx="38" cy="44" r="2" fill="#f43f5e" opacity="0.35" />
            <circle cx="62" cy="44" r="2" fill="#f43f5e" opacity="0.35" />
            {/* Happy Smile */}
            <path d="M46,49 Q50,53 54,49" stroke="#1e293b" strokeWidth="1.5" fill="none" />
          </g>
        </svg>
      </div>
    );
  }

  // Default Fallback Gradient Preset
  const gradientClass = AVATAR_GRADIENTS[gradientColor] || AVATAR_GRADIENTS.red;
  return (
    <div className={`${className} ${gradientClass} flex items-center justify-center text-white font-serif select-none shadow-md font-bold`}>
      {initials}
    </div>
  );
}
