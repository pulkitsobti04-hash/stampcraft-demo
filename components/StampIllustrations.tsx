import { StampType } from "@/lib/stampTypes";

interface IllustrationProps {
  className?: string;
}

export function RubberStampIllustration({
  className = "w-full h-auto",
}: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 220 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Traditional rubber stamp with turned beechwood handle and ink pad"
      className={className}
    >
      {/* Turned warm wood handle */}
      <path
        d="M84 28 C84 13 116 13 116 28 C116 40 109 47 107 64 L93 64 C91 47 84 40 84 28 Z"
        fill="#E0C39A"
        stroke="#16161D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Brushed metal collar */}
      <rect
        x="86"
        y="64"
        width="28"
        height="9"
        rx="2"
        fill="#D5D9E2"
        stroke="#16161D"
        strokeWidth="1.8"
      />
      {/* Bevel mount */}
      <path
        d="M44 92 L58 73 H142 L156 92 Z"
        fill="#E0C39A"
        stroke="#16161D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Mount base */}
      <rect
        x="36"
        y="92"
        width="128"
        height="21"
        rx="3"
        fill="#FFFFFF"
        stroke="#16161D"
        strokeWidth="1.8"
      />
      {/* Foam cushion */}
      <rect
        x="40"
        y="113"
        width="120"
        height="7"
        fill="#22222C"
        stroke="#16161D"
        strokeWidth="1.5"
      />
      {/* Deep-etched violet die */}
      <rect
        x="40"
        y="120"
        width="120"
        height="11"
        rx="2"
        fill="#3A2BDB"
        stroke="#16161D"
        strokeWidth="1.8"
      />
      <line x1="54" y1="131" x2="54" y2="136" stroke="#3A2BDB" strokeWidth="3" strokeLinecap="round" />
      <line x1="80" y1="131" x2="80" y2="136" stroke="#3A2BDB" strokeWidth="3" strokeLinecap="round" />
      <line x1="120" y1="131" x2="120" y2="136" stroke="#3A2BDB" strokeWidth="3" strokeLinecap="round" />
      <line x1="146" y1="131" x2="146" y2="136" stroke="#3A2BDB" strokeWidth="3" strokeLinecap="round" />

      {/* Companion ink pad */}
      <rect
        x="170"
        y="116"
        width="42"
        height="21"
        rx="4"
        fill="#FFFFFF"
        stroke="#16161D"
        strokeWidth="1.8"
      />
      <rect
        x="175"
        y="111"
        width="32"
        height="6"
        rx="2"
        fill="#3A2BDB"
        stroke="#16161D"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function PreInkedStampIllustration({
  className = "w-full h-auto",
}: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 220 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Sleek pre-inked flash stamp housing with micro-porous die"
      className={className}
    >
      {/* Smooth ergonomic grip */}
      <rect
        x="68"
        y="26"
        width="84"
        height="30"
        rx="8"
        fill="#3A2BDB"
        stroke="#16161D"
        strokeWidth="1.8"
      />
      <rect
        x="86"
        y="36"
        width="48"
        height="10"
        rx="3"
        fill="#FFFFFF"
        stroke="#16161D"
        strokeWidth="1.5"
      />

      {/* Precision metal ring */}
      <rect
        x="54"
        y="56"
        width="112"
        height="6"
        rx="2"
        fill="#D5D9E2"
        stroke="#16161D"
        strokeWidth="1.5"
      />

      {/* Satin polycarbonate body */}
      <path
        d="M52 62 H168 L176 108 H44 L52 62 Z"
        fill="#FFFFFF"
        stroke="#16161D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Index preview window */}
      <rect
        x="68"
        y="74"
        width="84"
        height="22"
        rx="3"
        fill="#F4F5F8"
        stroke="#9FA5B5"
        strokeWidth="1.5"
      />
      <line x1="80" y1="83" x2="140" y2="83" stroke="#3A2BDB" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="90" y1="89" x2="130" y2="89" stroke="#525466" strokeWidth="1.6" strokeLinecap="round" />

      {/* Micro-porous gel collar */}
      <rect
        x="46"
        y="108"
        width="128"
        height="16"
        rx="3"
        fill="#ECEEF1"
        stroke="#16161D"
        strokeWidth="1.8"
      />
      {/* Fine ink die */}
      <rect
        x="54"
        y="124"
        width="112"
        height="10"
        rx="2"
        fill="#22222C"
        stroke="#16161D"
        strokeWidth="1.6"
      />
      <line x1="60" y1="134" x2="160" y2="134" stroke="#3A2BDB" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function SelfInkingStampIllustration({
  className = "w-full h-auto",
}: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 220 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Self-inking stamp with built-in flip ink pad mechanism"
      className={className}
    >
      {/* Rounded top cap */}
      <path
        d="M58 36 C58 22 68 18 82 18 H138 C152 18 162 22 162 36 V60 H58 V36 Z"
        fill="#3A2BDB"
        stroke="#16161D"
        strokeWidth="1.8"
      />
      {/* Top index window */}
      <rect
        x="76"
        y="29"
        width="68"
        height="20"
        rx="3"
        fill="#FFFFFF"
        stroke="#16161D"
        strokeWidth="1.5"
      />
      <line x1="86" y1="37" x2="134" y2="37" stroke="#3A2BDB" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="94" y1="43" x2="126" y2="43" stroke="#525466" strokeWidth="1.6" strokeLinecap="round" />

      {/* Lower open frame */}
      <rect
        x="50"
        y="60"
        width="120"
        height="76"
        rx="6"
        fill="#FFFFFF"
        stroke="#16161D"
        strokeWidth="1.8"
      />

      {/* Brushed metal side release buttons */}
      <rect
        x="43"
        y="86"
        width="7"
        height="18"
        rx="2"
        fill="#D5D9E2"
        stroke="#16161D"
        strokeWidth="1.5"
      />
      <rect
        x="170"
        y="86"
        width="7"
        height="18"
        rx="2"
        fill="#D5D9E2"
        stroke="#16161D"
        strokeWidth="1.5"
      />

      {/* Internal replaceable ink cartridge */}
      <rect
        x="60"
        y="71"
        width="100"
        height="14"
        rx="3"
        fill="#22222C"
        stroke="#16161D"
        strokeWidth="1.5"
      />
      <rect x="64" y="81" width="92" height="4" rx="1" fill="#3A2BDB" />

      {/* Clear alignment window + flipping die plate */}
      <rect
        x="62"
        y="94"
        width="96"
        height="34"
        rx="4"
        fill="#F4F5F8"
        stroke="#9FA5B5"
        strokeWidth="1.5"
      />
      <rect
        x="74"
        y="109"
        width="72"
        height="9"
        rx="2"
        fill="#D5D9E2"
        stroke="#16161D"
        strokeWidth="1.5"
      />
      <line x1="78" y1="119" x2="142" y2="119" stroke="#3A2BDB" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function StampTypeIllustration({
  type,
  className,
}: {
  type: StampType;
  className?: string;
}) {
  if (type === "rubber") return <RubberStampIllustration className={className} />;
  if (type === "pre-inked")
    return <PreInkedStampIllustration className={className} />;
  return <SelfInkingStampIllustration className={className} />;
}
