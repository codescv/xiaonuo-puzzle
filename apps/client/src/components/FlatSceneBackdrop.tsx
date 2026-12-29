import React from 'react';

export type FlatSceneVariant = 'home' | 'ice' | 'bluey' | 'album';

interface FlatSceneBackdropProps {
  variant: FlatSceneVariant;
}

const PALETTES: Record<
  FlatSceneVariant,
  {
    sky: string;
    distant: string;
    hillBack: string;
    hillFront: string;
    accent: string;
    treeTop: string;
    treeTrunk: string;
    dot: string;
  }
> = {
  home: {
    sky: '#A9E1FF',
    distant: '#92D5FA',
    hillBack: '#7BD46D',
    hillFront: '#5EC259',
    accent: '#FFF6D6',
    treeTop: '#45AE4D',
    treeTrunk: '#A36A3E',
    dot: '#FFFFFF',
  },
  ice: {
    sky: '#C5E6FF',
    distant: '#B6D9FA',
    hillBack: '#D8CEFF',
    hillFront: '#EAF4FF',
    accent: '#FFD966',
    treeTop: '#8FB7F5',
    treeTrunk: '#9E8DC9',
    dot: '#FFFFFF',
  },
  bluey: {
    sky: '#A4DEFD',
    distant: '#8CD1F8',
    hillBack: '#72D365',
    hillFront: '#53BC50',
    accent: '#FFE57F',
    treeTop: '#3EA346',
    treeTrunk: '#9C6339',
    dot: '#FFF9D6',
  },
  album: {
    sky: '#FFEBC7',
    distant: '#FFE0AE',
    hillBack: '#A7E29B',
    hillFront: '#7BCE74',
    accent: '#FFB5C2',
    treeTop: '#5EB861',
    treeTrunk: '#A86E42',
    dot: '#FFFFFF',
  },
};

export const FlatSceneBackdrop: React.FC<FlatSceneBackdropProps> = ({ variant }) => {
  const p = PALETTES[variant];

  return (
    <div className="flat-scene-bg" aria-hidden="true">
      <svg
        className="flat-scene-svg"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
      >
        <rect width="1200" height="800" fill={p.sky} />

        {/* Soft puffy flat clouds */}
        <g fill="#FFFFFF" opacity={variant === 'ice' ? '0.72' : '0.85'}>
          <rect x="90" y="96" width="118" height="34" rx="17" />
          <circle cx="132" cy="96" r="24" />
          <circle cx="166" cy="98" r="18" />

          <rect x="920" y="128" width="136" height="36" rx="18" />
          <circle cx="968" cy="128" r="26" />
          <circle cx="1008" cy="130" r="20" />

          <rect x="520" y="72" width="96" height="28" rx="14" />
          <circle cx="560" cy="72" r="20" />
        </g>

        {/* Subtle twinkling stars for ice / home */}
        {variant === 'ice' && (
          <g fill={p.accent} opacity="0.88">
            <path d="M260 156L264 166L274 170L264 174L260 184L256 174L246 170L256 166Z" />
            <path d="M840 94L843 102L851 105L843 108L840 116L837 108L829 105L837 102Z" />
            <circle cx="420" cy="148" r="5" fill="#FFFFFF" />
            <circle cx="710" cy="172" r="4" fill="#FFFFFF" />
            <circle cx="1080" cy="210" r="5" fill="#FFFFFF" />
          </g>
        )}

        {/* Distant rounded silhouette hills (like Figure 1 background hills) */}
        <path
          d="M0 590 C110 510 210 520 310 585 C420 500 540 505 650 580 C770 495 900 500 1020 578 C1100 528 1155 535 1200 568 L1200 800 L0 800 Z"
          fill={p.distant}
        />

        {/* Back rolling flat hills */}
        <path
          d="M0 645 C140 582 280 588 410 645 C540 578 720 582 860 646 C990 592 1105 595 1200 638 L1200 800 L0 800 Z"
          fill={p.hillBack}
        />

        {/* Cute tiny flat trees on back hill */}
        <g>
          <rect x="210" y="572" width="10" height="36" rx="4" fill={p.treeTrunk} />
          <rect x="192" y="534" width="46" height="48" rx="16" fill={p.treeTop} />

          <rect x="978" y="582" width="10" height="34" rx="4" fill={p.treeTrunk} />
          <rect x="962" y="548" width="42" height="44" rx="15" fill={p.treeTop} />
        </g>

        {/* Foreground lush flat wavy hills */}
        <path
          d="M0 698 C175 648 335 660 495 708 C655 648 845 652 1010 704 C1095 676 1155 678 1200 696 L1200 800 L0 800 Z"
          fill={p.hillFront}
        />

        {/* Playful flat flowers / snow sparkles on foreground hills */}
        <g>
          <circle cx="145" cy="738" r="7" fill={p.dot} />
          <circle cx="145" cy="738" r="3" fill={p.accent} />

          <circle cx="388" cy="756" r="8" fill={p.dot} />
          <circle cx="388" cy="756" r="3.5" fill={p.accent} />

          <circle cx="820" cy="744" r="7" fill={p.dot} />
          <circle cx="820" cy="744" r="3" fill={p.accent} />

          <circle cx="1062" cy="762" r="8" fill={p.dot} />
          <circle cx="1062" cy="762" r="3.5" fill={p.accent} />

          <rect x="260" y="720" width="22" height="8" rx="4" fill="#FFFFFF" opacity="0.55" />
          <rect x="650" y="730" width="26" height="8" rx="4" fill="#FFFFFF" opacity="0.55" />
          <rect x="930" y="714" width="20" height="8" rx="4" fill="#FFFFFF" opacity="0.55" />
        </g>
      </svg>
    </div>
  );
};
