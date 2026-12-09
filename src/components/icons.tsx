import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'home'
  | 'receipt'
  | 'calendar'
  | 'wallet'
  | 'plus'
  | 'settings'
  | 'search'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'check'
  | 'close'
  | 'card'
  | 'trash'
  | 'pencil'
  | 'pause'
  | 'play'
  | 'arrow-up'
  | 'arrow-down'
  | 'swap'
  | 'clock'
  | 'alert'
  | 'chart'
  | 'download'
  | 'upload'
  | 'eye'
  | 'eye-off'
  | 'filter'
  | 'coins'
  | 'bank'
  | 'phone'
  | 'bell'
  | 'dots';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 22, color = '#1F2A24', strokeWidth = 1.8 }: IconProps) {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none' as const,
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {name === 'home' && (
        <>
          <Path d="M3.5 10.5 12 3.5l8.5 7" {...common} />
          <Path d="M5.5 9.5V20h13V9.5" {...common} />
          <Path d="M9.8 20v-5.2h4.4V20" {...common} />
        </>
      )}
      {name === 'receipt' && (
        <>
          <Path d="M5.5 3.5h13v17l-2.2-1.6L14 20.5l-2-1.6-2 1.6-2.3-1.6L5.5 20.5z" {...common} />
          <Path d="M9 8h6M9 12h6" {...common} />
        </>
      )}
      {name === 'calendar' && (
        <>
          <Rect x="3.5" y="5" width="17" height="15.5" rx="3" {...common} />
          <Path d="M3.5 10h17M8 3v4M16 3v4" {...common} />
        </>
      )}
      {name === 'wallet' && (
        <>
          <Rect x="3" y="6" width="18" height="13" rx="3.5" {...common} />
          <Path d="M3 10h18" {...common} />
          <Circle cx="16.5" cy="14.7" r="1.2" fill={color} stroke="none" />
        </>
      )}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...common} strokeWidth={strokeWidth + 0.4} />}
      {name === 'settings' && (
        <>
          <Circle cx="12" cy="12" r="3" {...common} />
          <Path
            d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a1.7 1.7 0 0 0-1.6-1.1H1.2a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 3 8.7a1.7 1.7 0 0 0-.4-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.4H7.4A1.7 1.7 0 0 0 8.5 3V2.8a2 2 0 1 1 4 0V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.6 1h.2a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.6 1z"
            {...common}
          />
        </>
      )}
      {name === 'search' && (
        <>
          <Circle cx="10.8" cy="10.8" r="6.3" {...common} />
          <Path d="m15.6 15.6 4.4 4.4" {...common} />
        </>
      )}
      {name === 'chevron-down' && <Path d="m6 9.5 6 6 6-6" {...common} />}
      {name === 'chevron-left' && <Path d="m14.5 6-6 6 6 6" {...common} />}
      {name === 'chevron-right' && <Path d="m9.5 6 6 6-6 6" {...common} />}
      {name === 'check' && <Path d="m5 12.5 4.5 4.5L19 7" {...common} strokeWidth={strokeWidth + 0.4} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6 6 18" {...common} />}
      {name === 'card' && (
        <>
          <Rect x="2.5" y="5.5" width="19" height="13" rx="2.5" {...common} />
          <Path d="M2.5 10h19" {...common} />
          <Path d="M6 14.5h4" {...common} />
        </>
      )}
      {name === 'trash' && (
        <>
          <Path d="M4 7h16M9.5 7V4.8h5V7M6.5 7l1 13h9l1-13" {...common} />
        </>
      )}
      {name === 'pencil' && (
        <>
          <Path d="M4 20h4L20 8l-4-4L4 16z" {...common} />
          <Path d="m14 6 4 4" {...common} />
        </>
      )}
      {name === 'pause' && <Path d="M9 5v14M15 5v14" {...common} strokeWidth={strokeWidth + 1} />}
      {name === 'play' && <Path d="M8 5.5 18 12 8 18.5z" {...common} />}
      {name === 'arrow-up' && <Path d="M12 19V5M6 11l6-6 6 6" {...common} />}
      {name === 'arrow-down' && <Path d="M12 5v14M6 13l6 6 6-6" {...common} />}
      {name === 'swap' && <Path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5" {...common} />}
      {name === 'clock' && (
        <>
          <Circle cx="12" cy="12" r="8.5" {...common} />
          <Path d="M12 7.5V12l3 2" {...common} />
        </>
      )}
      {name === 'alert' && (
        <>
          <Path d="M12 4 2.8 20h18.4z" {...common} />
          <Path d="M12 10v4.5" {...common} />
          <Circle cx="12" cy="17.3" r="0.9" fill={color} stroke="none" />
        </>
      )}
      {name === 'chart' && (
        <>
          <Path d="M4 20V4" {...common} />
          <Path d="M4 20h16" {...common} />
          <Path d="M8 20v-6M13 20V8M18 20v-9" {...common} strokeWidth={strokeWidth + 1.2} />
        </>
      )}
      {name === 'download' && <Path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M4.5 19.5h15" {...common} />}
      {name === 'upload' && <Path d="M12 15V4m0 0 4.5 4.5M12 4 7.5 8.5M4.5 19.5h15" {...common} />}
      {name === 'eye' && (
        <>
          <Path d="M2.8 12S6 6.5 12 6.5 21.2 12 21.2 12 18 17.5 12 17.5 2.8 12 2.8 12Z" {...common} />
          <Circle cx="12" cy="12" r="2.6" {...common} />
        </>
      )}
      {name === 'eye-off' && (
        <>
          <Path d="M4 4l16 16" {...common} />
          <Path d="M9.5 5.3A9.7 9.7 0 0 1 12 5c6 0 9.2 7 9.2 7a17 17 0 0 1-2.7 3.4M6.3 7.4A16.8 16.8 0 0 0 2.8 12S6 19 12 19a9.4 9.4 0 0 0 3.6-.7" {...common} />
        </>
      )}
      {name === 'filter' && <Path d="M4 6h16M7 12h10M10 18h4" {...common} />}
      {name === 'coins' && (
        <>
          <Circle cx="9" cy="9" r="5.2" {...common} />
          <Path d="M14.5 5.4a5.2 5.2 0 0 1 0 13.2M4.5 15.6a5.2 5.2 0 0 0 9 1.8" {...common} />
        </>
      )}
      {name === 'bank' && (
        <>
          <Path d="M3.5 9.5 12 4l8.5 5.5" {...common} />
          <Path d="M5.5 9.5v9M10 9.5v9M14 9.5v9M18.5 9.5v9M3 19.5h18" {...common} />
        </>
      )}
      {name === 'phone' && (
        <>
          <Rect x="6.5" y="2.5" width="11" height="19" rx="3" {...common} />
          <Path d="M10.5 18.8h3" {...common} />
        </>
      )}
      {name === 'bell' && (
        <>
          <Path d="M6 10a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10Z" {...common} />
          <Path d="M10 19a2.2 2.2 0 0 0 4 0" {...common} />
        </>
      )}
      {name === 'dots' && (
        <>
          <Circle cx="6" cy="12" r="1.4" fill={color} stroke="none" />
          <Circle cx="12" cy="12" r="1.4" fill={color} stroke="none" />
          <Circle cx="18" cy="12" r="1.4" fill={color} stroke="none" />
        </>
      )}
    </Svg>
  );
}
