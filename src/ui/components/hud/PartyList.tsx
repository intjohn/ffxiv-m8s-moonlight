import { useRef, useCallback, useMemo, useEffect } from 'react';
import { type PartyRoleName, ALL_ROLES } from '@/party/partyRole';
import { gameEventSystem } from '@/events/gameEventSystem';
import clsx from 'clsx';

import styles from './PartyList.module.css';

export interface PartyRowHandle {
  updateHp: (hp: number) => void;
}

interface PartyRowProps {
  label: string;
  fullHp: number;
  isPlayer?: boolean;
  onPartyRowMount: (handle: PartyRowHandle | null) => void;
}

const PartyRow = ({ label, fullHp, isPlayer = false, onPartyRowMount }: PartyRowProps) => {
  const hpBarFillRef = useRef<HTMLDivElement>(null);
  const hpBarLostRef = useRef<HTMLDivElement>(null);
  const hpTextRef = useRef<HTMLDivElement>(null);
  const currentHp = useRef<number>(fullHp);

  const handlePartyRowMount = useCallback(
    (partyRowNode: HTMLDivElement | null) => {
      if (partyRowNode) {
        onPartyRowMount({
          updateHp: (hp: number) => {
            const newFillWidth = Math.max(Math.min((hp / fullHp) * 100, 100), 0);
            const currentFillWidth = Math.max(Math.min((currentHp.current / fullHp) * 100, 100), 0);
            if (newFillWidth < currentFillWidth) {
              hpBarLostRef.current?.style.setProperty('--lost-width', `${currentFillWidth}%`);
              hpBarLostRef.current?.classList.add(styles.active);
              setTimeout(() => {
                hpBarLostRef.current?.classList.remove(styles.active);
              }, 200);
            }
            hpBarFillRef.current?.style.setProperty('--fill-width', `${newFillWidth}%`);
            if (hpTextRef.current) {
              hpTextRef.current.textContent = `${hp}`;
            }
            currentHp.current = hp;
          },
        });
      }
    },
    [fullHp, onPartyRowMount],
  );

  return (
    <div className={clsx(styles.partyRow, isPlayer && styles.playerRow)} ref={handlePartyRowMount}>
      <div className={styles.labelRow}>{label}</div>
      <div className={styles.hpRow}>
        <div className={styles.hpBar}>
          <div className={styles.hpBarLost} ref={hpBarLostRef}></div>
          <div className={styles.hpBarFill} ref={hpBarFillRef}></div>
        </div>
        <div className={styles.hpText} ref={hpTextRef}>
          {fullHp}
        </div>
      </div>
    </div>
  );
};

export interface PartyListProps {
  partyRoles: PartyRoleName[];
  playerRole: PartyRoleName;
  fullHp: number;
}

const PartyList = ({ partyRoles, playerRole, fullHp }: PartyListProps) => {
  const handleRef = useRef<Record<PartyRoleName, PartyRowHandle | null>>({
    MT: null,
    ST: null,
    H1: null,
    H2: null,
    D1: null,
    D2: null,
    D3: null,
    D4: null,
  });

  const roleMountHandlers = useMemo(
    () =>
      Object.fromEntries(
        ALL_ROLES.map(role => [
          role,
          (handle: PartyRowHandle | null) => {
            handleRef.current[role] = handle;
          },
        ]),
      ),
    [],
  );

  const rolesInOrder = useMemo(
    () => ALL_ROLES.filter(role => partyRoles.includes(role) && role !== playerRole),
    [partyRoles, playerRole],
  );

  useEffect(() => {
    return gameEventSystem.on('updatePartyHp', (role: PartyRoleName, hp: number) => {
      handleRef.current[role]?.updateHp(hp);
    });
  }, []);

  return (
    <div className={styles.partyList}>
      <PartyRow
        key={playerRole}
        label={playerRole}
        fullHp={fullHp}
        isPlayer={true}
        onPartyRowMount={roleMountHandlers[playerRole]}
      />
      {rolesInOrder.map(role => (
        <PartyRow
          key={role}
          label={role}
          fullHp={fullHp}
          onPartyRowMount={roleMountHandlers[role]}
        />
      ))}
    </div>
  );
};

export default PartyList;
