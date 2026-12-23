import React from 'react';
import type { PolandVoivodeship } from '../types/jobs';

export interface VoivodeshipGeoInfo {
  name: PolandVoivodeship;
  short: string;
  capital: string;
  lat: number;
  lng: number;
  shieldBg: string;
  shieldAccent: string;
  emblemColor: string;
  mottoSymbol: 'eagle' | 'griffin' | 'crown' | 'cross' | 'star' | 'boat' | 'bull' | 'deer';
}

export const POLAND_VOIVODESHIPS_GEO: VoivodeshipGeoInfo[] = [
  {
    name: 'Dolnośląskie',
    short: 'Dolnośląskie',
    capital: 'Wrocław',
    lat: 51.1079,
    lng: 17.0385,
    shieldBg: '#facc15',
    shieldAccent: '#111827',
    emblemColor: '#111827',
    mottoSymbol: 'eagle',
  },
  {
    name: 'Kujawsko-Pomorskie',
    short: 'Kuj.-Pom.',
    capital: 'Bydgoszcz / Toruń',
    lat: 53.0138,
    lng: 18.5984,
    shieldBg: '#ffffff',
    shieldAccent: '#dc2626',
    emblemColor: '#111827',
    mottoSymbol: 'crown',
  },
  {
    name: 'Lubelskie',
    short: 'Lubelskie',
    capital: 'Lublin',
    lat: 51.2465,
    lng: 22.5684,
    shieldBg: '#dc2626',
    shieldAccent: '#facc15',
    emblemColor: '#ffffff',
    mottoSymbol: 'deer',
  },
  {
    name: 'Lubuskie',
    short: 'Lubuskie',
    capital: 'Zielona Góra',
    lat: 51.9356,
    lng: 15.5062,
    shieldBg: '#16a34a',
    shieldAccent: '#dc2626',
    emblemColor: '#facc15',
    mottoSymbol: 'eagle',
  },
  {
    name: 'Łódzkie',
    short: 'Łódzkie',
    capital: 'Łódź',
    lat: 51.7592,
    lng: 19.456,
    shieldBg: '#dc2626',
    shieldAccent: '#facc15',
    emblemColor: '#facc15',
    mottoSymbol: 'boat',
  },
  {
    name: 'Małopolskie',
    short: 'Małopolskie',
    capital: 'Kraków',
    lat: 50.0647,
    lng: 19.945,
    shieldBg: '#b91c1c',
    shieldAccent: '#facc15',
    emblemColor: '#ffffff',
    mottoSymbol: 'crown',
  },
  {
    name: 'Mazowieckie',
    short: 'Mazowieckie',
    capital: 'Warszawa',
    lat: 52.2297,
    lng: 21.0122,
    shieldBg: '#dc2626',
    shieldAccent: '#f8fafc',
    emblemColor: '#ffffff',
    mottoSymbol: 'eagle',
  },
  {
    name: 'Opolskie',
    short: 'Opolskie',
    capital: 'Opole',
    lat: 50.6751,
    lng: 17.9213,
    shieldBg: '#1d4ed8',
    shieldAccent: '#facc15',
    emblemColor: '#facc15',
    mottoSymbol: 'eagle',
  },
  {
    name: 'Podkarpackie',
    short: 'Podkarpackie',
    capital: 'Rzeszów',
    lat: 50.0412,
    lng: 21.9991,
    shieldBg: '#1d4ed8',
    shieldAccent: '#dc2626',
    emblemColor: '#ffffff',
    mottoSymbol: 'griffin',
  },
  {
    name: 'Podlaskie',
    short: 'Podlaskie',
    capital: 'Białystok',
    lat: 53.1325,
    lng: 23.1688,
    shieldBg: '#dc2626',
    shieldAccent: '#facc15',
    emblemColor: '#ffffff',
    mottoSymbol: 'cross',
  },
  {
    name: 'Pomorskie',
    short: 'Pomorskie',
    capital: 'Gdańsk',
    lat: 54.352,
    lng: 18.6466,
    shieldBg: '#facc15',
    shieldAccent: '#111827',
    emblemColor: '#111827',
    mottoSymbol: 'griffin',
  },
  {
    name: 'Śląskie',
    short: 'Śląskie',
    capital: 'Katowice',
    lat: 50.2649,
    lng: 19.0238,
    shieldBg: '#1d4ed8',
    shieldAccent: '#facc15',
    emblemColor: '#facc15',
    mottoSymbol: 'eagle',
  },
  {
    name: 'Świętokrzyskie',
    short: 'Świętokrz.',
    capital: 'Kielce',
    lat: 50.8661,
    lng: 20.6286,
    shieldBg: '#1e40af',
    shieldAccent: '#dc2626',
    emblemColor: '#facc15',
    mottoSymbol: 'cross',
  },
  {
    name: 'Warmińsko-Mazurskie',
    short: 'Warm.-Maz.',
    capital: 'Olsztyn',
    lat: 53.7784,
    lng: 20.4801,
    shieldBg: '#dc2626',
    shieldAccent: '#1d4ed8',
    emblemColor: '#ffffff',
    mottoSymbol: 'star',
  },
  {
    name: 'Wielkopolskie',
    short: 'Wielkopol.',
    capital: 'Poznań',
    lat: 52.4064,
    lng: 16.9252,
    shieldBg: '#dc2626',
    shieldAccent: '#facc15',
    emblemColor: '#ffffff',
    mottoSymbol: 'eagle',
  },
  {
    name: 'Zachodniopomorskie',
    short: 'Zachodniop.',
    capital: 'Szczecin',
    lat: 53.4285,
    lng: 14.5528,
    shieldBg: '#ffffff',
    shieldAccent: '#dc2626',
    emblemColor: '#dc2626',
    mottoSymbol: 'griffin',
  },
];

export function findVoivodeshipGeo(name: string): VoivodeshipGeoInfo | undefined {
  const lower = name.toLowerCase();
  return POLAND_VOIVODESHIPS_GEO.find((v) => v.name.toLowerCase() === lower);
}

interface VoivodeshipCrestProps {
  name: string;
  className?: string;
}

/**
 * Crisp inline vector heraldic shield emblem (herb) for every Polish voivodeship.
 */
export const VoivodeshipCrest: React.FC<VoivodeshipCrestProps> = ({
  name,
  className = 'w-5 h-6',
}) => {
  const info = findVoivodeshipGeo(name) || POLAND_VOIVODESHIPS_GEO[5];

  return (
    <svg
      viewBox="0 0 24 28"
      className={`shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] ${className}`}
      aria-hidden="true"
    >
      {/* Classic heraldic shield body */}
      <path
        d="M2 2 H22 V13 C22 20 17 24.5 12 27 C7 24.5 2 20 2 13 Z"
        fill={info.shieldBg}
        stroke="#f8fafc"
        strokeWidth="1.4"
      />
      {/* Top heraldic trim */}
      <path d="M2.6 2.6 H21.4 V6.2 H2.6 Z" fill={info.shieldAccent} opacity="0.28" />

      {info.mottoSymbol === 'crown' && (
        <>
          <path d="M6.5 10.5 L8.5 6.5 L12 9 L15.5 6.5 L17.5 10.5 Z" fill="#facc15" />
          <path
            d="M12 12 L16.2 15.5 L14.5 20.5 H9.5 L7.8 15.5 Z"
            fill={info.emblemColor}
            opacity="0.95"
          />
        </>
      )}
      {info.mottoSymbol === 'eagle' && (
        <>
          <path
            d="M12 6.5 L14.2 10 L19 9.5 L16 14 L17.2 19.5 L12 17 L6.8 19.5 L8 14 L5 9.5 L9.8 10 Z"
            fill={info.emblemColor}
          />
          <circle cx="12" cy="11.5" r="1.4" fill={info.shieldAccent} />
        </>
      )}
      {info.mottoSymbol === 'griffin' && (
        <>
          <path
            d="M7 18 C7 12 10 8 15.5 7 L14 11 L18 11.5 C16.5 15 15 17.5 13 20 L8.5 20 Z"
            fill={info.emblemColor}
          />
          <circle cx="13.5" cy="9.6" r="1" fill="#facc15" />
        </>
      )}
      {info.mottoSymbol === 'cross' && (
        <>
          <rect x="10.4" y="6.5" width="3.2" height="14.5" rx="0.8" fill={info.emblemColor} />
          <rect x="6.5" y="10.8" width="11" height="3.2" rx="0.8" fill={info.emblemColor} />
        </>
      )}
      {info.mottoSymbol === 'star' && (
        <>
          <path
            d="M12 6 L13.8 11 L19 11 L14.8 14.2 L16.3 19.2 L12 16.2 L7.7 19.2 L9.2 14.2 L5 11 L10.2 11 Z"
            fill={info.emblemColor}
          />
        </>
      )}
      {info.mottoSymbol === 'boat' && (
        <>
          <path d="M5.5 14 H18.5 L16.2 19 H7.8 Z" fill={info.emblemColor} />
          <rect x="11.2" y="7.5" width="1.6" height="6.5" fill={info.emblemColor} />
          <path d="M12.8 8 L17.5 12.2 H12.8 Z" fill="#ffffff" />
        </>
      )}
      {info.mottoSymbol === 'deer' && (
        <>
          <path
            d="M12 7 L15 12 L14 19 H10 L9 12 Z"
            fill={info.emblemColor}
          />
          <path d="M9 10 L6.5 6.8 M15 10 L17.5 6.8" stroke={info.shieldAccent} strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
      {info.mottoSymbol === 'bull' && (
        <>
          <circle cx="12" cy="14" r="4.8" fill={info.emblemColor} />
          <path d="M7.5 11 L5.8 7.5 M16.5 11 L18.2 7.5" stroke={info.shieldAccent} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};
