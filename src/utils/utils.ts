type NavigatorWithUAData = Navigator & {
  userAgentData?: {
    platform?: string;
  };
};

export function isMacOS(): boolean {
  // 1. Check the modern userAgentData API
  const nav = navigator as NavigatorWithUAData;
  if (nav.userAgentData?.platform) {
    const platform = nav.userAgentData.platform.toLowerCase();
    if (platform.includes('mac')) return true;
    return false;
  }

  // 2. Fallback to parsing the userAgent string
  const userAgent = navigator.userAgent.toLowerCase();
  if (userAgent.includes('macintosh') || userAgent.includes('mac os')) return true;
  return false;
}

export function removeFromArray<T>(
  arr: T[],
  target: T,
  isEqual: (a: T, b: T) => boolean = (a, b) => a === b,
): T[] {
  const filtered = arr.filter(item => !isEqual(item, target));
  return filtered.length === arr.length ? arr : filtered;
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
