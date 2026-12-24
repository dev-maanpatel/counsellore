import { useStored } from '@/hooks/useStore';
import { formatMoney } from '@/lib/format';
import { getSettings } from '@/services/settings';

/** Settings from the admin portal, plus the consultation fee ready to print. */
export function useSettings() {
  const settings = useStored(getSettings);
  return { ...settings, feeText: formatMoney(settings.fee) };
}
