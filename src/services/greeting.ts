export type GreetingPeriod = 'morning' | 'afternoon' | 'evening';

export function getGreetingPeriod(): GreetingPeriod {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

export function getGreetingLabel(period: GreetingPeriod): string {
  switch (period) {
    case 'morning':
      return 'GOOD MORNING,';
    case 'afternoon':
      return 'GOOD AFTERNOON,';
    case 'evening':
      return 'GOOD EVENING,';
  }
}

export function getFirstName(email: string | null): string {
  if (!email) return 'PLAYER';
  const prefix = email.split('@')[0];
  const name = prefix.split('.')[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
}
