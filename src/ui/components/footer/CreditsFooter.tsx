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
    if (event.target instanceof Node && !document.getElementById('creditsFooter')?.contains(event.target)) {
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
        <div className={clsx(styles.creditsEdgeLine, styles.creditsEdgeLineLeft)} aria-hidden="true"></div>
        <button type="button" id="creditsToggle" className={styles.creditsToggle} onClick={handleToggle}>Credits</button>
        <div className={clsx(styles.creditsEdgeLine, styles.creditsEdgeLineRight)} aria-hidden="true"></div>
      </div>
      <div id="creditsPanel" className={styles.creditsPanel}>
        <p>Background Music by <a href="https://amachamusic.chagasi.com/" target="_blank" rel="noopener noreferrer">Amacha Music Factory</a></p>
        <p>Sound Effects by <a href="https://soundeffect-lab.info/" target="_blank" rel="noopener noreferrer">Sound Effect Lab</a></p>
      </div>
    </footer>
  );
};

export default CreditsFooter;
