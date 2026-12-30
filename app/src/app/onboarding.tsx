import { useState } from 'react';
import { Splash } from '../components/Auth';
import { useTheme } from '../theme';
import Login from './login';

let played = false;

/** Анх нээхэд хөдөлгөөнт танилцуулга, дараа нь нэвтрэх дэлгэц. */
export default function Onboarding() {
  useTheme();
  const [splash, setSplash] = useState(!played);
  return splash ? <Splash onDone={() => { played = true; setSplash(false); }} /> : <Login drop />;
}
