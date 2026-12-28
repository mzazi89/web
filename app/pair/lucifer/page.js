import PairScreen from '../PairScreen';
import BotPlans from '@/components/BotPlans';

// MZAZI TECH — /pair/lucifer. Pairs LUCIFER X CRASHER only.

export const metadata = {
  title: 'Pair LUCIFER X CRASHER — MZAZI TECH',
  description:
    'Connect your WhatsApp number to LUCIFER X CRASHER. Enter the number, get an 8-character pairing code and link the device from WhatsApp in under a minute.',
  alternates: { canonical: 'https://www.mzazitech.co.ke/pair/lucifer' },
};

export default function PairLuciferPage() {
  return (
    <>
      <PairScreen kind="lucifer" />
      <div style={{ maxWidth: 1040, margin: '0 auto', padding: '0 18px 60px' }}>
        <BotPlans bot="lucifer" botName="LUCIFER X CRASHER" />
      </div>
    </>
  );
}
