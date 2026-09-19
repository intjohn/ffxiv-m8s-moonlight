import { Children, useEffect, useState, type ReactNode } from 'react';
import clsx from 'clsx';

import styles from './Slideshow.module.css';

type SlideshowProps = {
  children: ReactNode;
  className?: string;
};

const Slideshow = ({ children, className }: SlideshowProps) => {
  const slides = Children.toArray(children);
  const [index, setIndex] = useState(0);
  const lastIndex = Math.max(0, slides.length - 1);

  useEffect(() => {
    setIndex(current => Math.min(current, lastIndex));
  }, [lastIndex]);

  return (
    <div className={clsx(styles.slideshow, className)}>
      <div className={styles.row}>
        <button
          type="button"
          className={styles.arrow}
          aria-label="上一頁"
          disabled={index <= 0}
          onClick={() => setIndex(current => Math.max(0, current - 1))}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
          </svg>
        </button>
        <div className={styles.viewport}>
          <div className={styles.track} style={{ transform: `translateX(-${index * 100}%)` }}>
            {slides.map((slide, slideIndex) => (
              <div key={slideIndex} className={styles.slide} aria-hidden={slideIndex !== index}>
                {slide}
              </div>
            ))}
          </div>
        </div>
        <button
          type="button"
          className={styles.arrow}
          aria-label="下一頁"
          disabled={index >= lastIndex}
          onClick={() => setIndex(current => Math.min(lastIndex, current + 1))}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />
          </svg>
        </button>
      </div>
      {slides.length > 1 && (
        <div className={styles.dots} role="tablist" aria-label="幻燈片頁次">
          {slides.map((_, slideIndex) => (
            <button
              key={slideIndex}
              type="button"
              role="tab"
              className={clsx(styles.dot, slideIndex === index && styles.dotActive)}
              aria-label={`第 ${slideIndex + 1} 頁`}
              aria-selected={slideIndex === index}
              onClick={() => setIndex(slideIndex)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Slideshow;
