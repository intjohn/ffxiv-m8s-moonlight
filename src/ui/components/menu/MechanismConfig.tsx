import CloseButton from '../button/CloseButton';
import clsx from 'clsx';
import styles from './MechanismConfig.module.css';
import SwitchButton from '../switchButton/SwitchButton';
import { useGameStore } from '@/store/gameStore';
import { useTranslation } from 'react-i18next';
import { getTimelineI18nNs, getTimelineOptionDefs } from '@/mechanisms/timelineRegistry';

export type MechanismConfigProps = {
  isOpen: boolean;
  onClose: () => void;
};

const MechanismConfig = ({ isOpen, onClose }: MechanismConfigProps) => {
  const { t } = useTranslation();
  const spreadStrategy = useGameStore(state => state.strategyId);
  const setSpreadStrategy = useGameStore(state => state.setStrategyId);
  const timeline = useGameStore(state => state.timeline);
  const timelineOptions = useGameStore(state => state.timelineOptions);
  const setTimelineOption = useGameStore(state => state.setTimelineOption);
  const optionNs = getTimelineI18nNs(timeline);
  const optionDefs = getTimelineOptionDefs(timeline);
  const selectedOptions = timelineOptions[timeline] as
    Record<string, string | undefined> | undefined;

  return (
    <div className={clsx(styles.mechanismConfig, isOpen && styles.isOpen)}>
      <CloseButton onClick={onClose} className={styles.closeButton} />
      <h2 className={styles.title}>機制設定</h2>
      <div className={styles.twoColumn}>
        <label>使用攻略</label>
        <SwitchButton
          options={[
            { label: 'Game8', value: 'Game8' },
            { label: 'MMW', value: 'MMW' },
          ]}
          selectedValue={spreadStrategy}
          onChange={setSpreadStrategy}
          narrow
        />
      </div>
      {Object.entries(optionDefs).map(([optionKey, optionDef]) => (
        <div className={styles.twoColumn} key={optionKey}>
          <label>{t(`options.${optionKey}.description`, { ns: optionNs })}</label>
          <SwitchButton
            options={[
              { label: t('offRandom'), value: undefined },
              ...Object.keys(optionDef.labels).map(labelKey => ({
                label: t(`options.${optionKey}.labels.${labelKey}`, { ns: optionNs }),
                value: labelKey,
              })),
            ]}
            selectedValue={selectedOptions?.[optionKey]}
            onChange={(value: string | undefined) => setTimelineOption(timeline, optionKey, value)}
            narrow
          />
        </div>
      ))}
    </div>
  );
};

export default MechanismConfig;
