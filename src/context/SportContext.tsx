import React, {createContext, useContext, useState} from 'react';
import {Sport} from '../data/types';

interface SportContextValue {
  axiomSport: Sport;
  setAxiomSport: (sport: Sport) => void;
}

const SportContext = createContext<SportContextValue | null>(null);

export function SportProvider({children}: {children: React.ReactNode}) {
  const [axiomSport, setAxiomSport] = useState<Sport>('MLB');

  return (
    <SportContext.Provider value={{axiomSport, setAxiomSport}}>
      {children}
    </SportContext.Provider>
  );
}

export function useSport(): SportContextValue {
  const ctx = useContext(SportContext);
  if (!ctx) {
    throw new Error('useSport must be used within a SportProvider');
  }
  return ctx;
}
