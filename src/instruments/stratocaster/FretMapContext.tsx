import { createContext, useContext, useState, type ReactNode } from 'react';
import type { FretMap } from './fret-map';

type SetFretMap = (fretMap: FretMap | null) => void;

const FretMapContext = createContext<FretMap | null>(null);
const SetFretMapContext = createContext<SetFretMap | null>(null);

export function FretMapProvider({ children }: { children: ReactNode }) {
  const [fretMap, setFretMap] = useState<FretMap | null>(null);
  return (
    <SetFretMapContext.Provider value={setFretMap}>
      <FretMapContext.Provider value={fretMap}>{children}</FretMapContext.Provider>
    </SetFretMapContext.Provider>
  );
}

export function useFretMap(): FretMap | null {
  return useContext(FretMapContext);
}

export function useSetFretMap(): SetFretMap {
  const setFretMap = useContext(SetFretMapContext);
  if (setFretMap === null) throw new Error('useSetFretMap needs a FretMapProvider');
  return setFretMap;
}
