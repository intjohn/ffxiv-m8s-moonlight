import { useState, useCallback, useEffect } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import clsx from 'clsx';
import styles from './CreditsFooter.module.css';

const CreditsFooter = () => {
  const { t } = useTranslation('credits');
  const [isExpanded, setIsExpanded] = useState(false);

  const handleEscKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      setIsExpanded(false);
    }
  }, []);

  const handleToggle = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  const handleClickOutside = useCallback((event: MouseEvent) => {
    if (
      event.target instanceof Node &&
      !document.getElementById('creditsFooter')?.contains(event.target)
    ) {
      setIsExpanded(false);
    }
  }, []);

  useEffect(() => {
    if (isExpanded) {
      document.addEventListener('keydown', handleEscKeyDown);
      document.addEventListener('click', handleClickOutside);
    } else {
      document.removeEventListener('keydown', handleEscKeyDown);
      document.removeEventListener('click', handleClickOutside);
    }
  }, [isExpanded, handleEscKeyDown, handleClickOutside]);

  useEffect(() => {
    return () => {
      document.removeEventListener('keydown', handleEscKeyDown);
      document.removeEventListener('click', handleClickOutside);
    };
  }, [handleEscKeyDown, handleClickOutside]);

  return (
    <footer id="creditsFooter" className={clsx(styles.creditsFooter)} aria-expanded={isExpanded}>
      <div className={styles.creditsToggleBar}>
        <div
          className={clsx(styles.creditsEdgeLine, styles.creditsEdgeLineLeft)}
          aria-hidden="true"
        ></div>
        <button
          type="button"
          id="creditsToggle"
          className={styles.creditsToggle}
          onClick={handleToggle}
        >
          {t('toggle')}
        </button>
        <div
          className={clsx(styles.creditsEdgeLine, styles.creditsEdgeLineRight)}
          aria-hidden="true"
        ></div>
      </div>
      <div id="creditsPanel" className={styles.creditsPanel}>
        <div className={styles.disclaimerColumn}>
          <h3>{t('disclaimerTitle')}</h3>
          <ul className={styles.creditsInnerText}>
            <li>{t('nature')}</li>
            <li>
              <Trans i18nKey="copyright" ns="credits" components={{ owner: <b /> }} />
            </li>
            <li>{t('assets')}</li>
            <li>
              <Trans
                i18nKey="takedown"
                ns="credits"
                components={{ email: <a href="mailto:radiocat2728@gmail.com" /> }}
              />
            </li>
          </ul>
        </div>
        <div className={styles.creditsColumn}>
          <h3>{t('creditsTitle')}</h3>
          <ul className={styles.creditsInnerText}>
            <li>
              <Trans
                i18nKey="bgm"
                ns="credits"
                components={{
                  site: (
                    <a
                      href="https://amachamusic.chagasi.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  ),
                }}
              />
            </li>
            <li>
              <Trans
                i18nKey="sfx"
                ns="credits"
                components={{
                  site: (
                    <a
                      href="https://soundeffect-lab.info/"
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  ),
                }}
              />
            </li>
            <li>
              <Trans
                i18nKey="icons"
                ns="credits"
                components={{
                  site: (
                    <a href="https://game-icons.net/" target="_blank" rel="noopener noreferrer" />
                  ),
                }}
              />
            </li>
            <li>
              <Trans
                i18nKey="strategies"
                ns="credits"
                components={{
                  siteGame8: (
                    <a href="https://game8.jp/" target="_blank" rel="noopener noreferrer" />
                  ),
                  siteMmw: (
                    <a
                      href="https://space.bilibili.com/1578887"
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  ),
                }}
              />
            </li>
            <li>{t('builtWith')}</li>
          </ul>
        </div>
      </div>
    </footer>
  );
};

export default CreditsFooter;
