import { useState, useCallback, useEffect } from 'react';
import clsx from 'clsx';
import styles from './CreditsFooter.module.css';

const CreditsFooter = () => {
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
          About & Credits
        </button>
        <div
          className={clsx(styles.creditsEdgeLine, styles.creditsEdgeLineRight)}
          aria-hidden="true"
        ></div>
      </div>
      <div id="creditsPanel" className={styles.creditsPanel}>
        <div className={styles.disclaimerColumn}>
          <h3>Unofficial Disclaimer</h3>
          <ul className={styles.creditsInnerText}>
            <li>
              Nature of Project: This is a non-commercial, fan-made mechanic simulator inspired by
              the "Beckon Moonlight" mechanic. It is created solely for personal practice and
              community strategy sharing. This tool is completely free to use, requires no
              registration, and will never contain advertisements or any form of monetization.
            </li>
            <li>
              Copyright Notice: All original game designs, mechanics, concepts, and trademarks
              referenced belong entirely to <b>Square Enix</b>. No copyright infringement is
              intended.
            </li>
            <li>
              Assets & Credits: All 3D models and UI components are self-made. Sound effects and
              background music are sourced from free/authorized libraries (see the Credits column).
            </li>
            <li>
              Take-down Policy: If the copyright owners wish to have this project removed, please
              contact <a href="mailto:radiocat2728@gmail.com">radiocat2728@gmail.com</a>. I will
              immediately comply and take down the website.
            </li>
          </ul>
        </div>
        <div className={styles.creditsColumn}>
          <h3>Credits</h3>
          <ul className={styles.creditsInnerText}>
            <li>
              Background Music from{' '}
              <a href="https://amachamusic.chagasi.com/" target="_blank" rel="noopener noreferrer">
                甘茶の音楽工房 (Amacha Music Factory)
              </a>
            </li>
            <li>
              Sound Effects from{' '}
              <a href="https://soundeffect-lab.info/" target="_blank" rel="noopener noreferrer">
                效果音ラボ (Sound Effect Lab)
              </a>
            </li>
            <li>
              Strategies from{' '}
              <a href="https://game8.jp/" target="_blank" rel="noopener noreferrer">
                ゲームエイト (Game8)
              </a>
            </li>
            <li>Built with Three.js and React.js</li>
          </ul>
        </div>
      </div>
    </footer>
  );
};

export default CreditsFooter;
