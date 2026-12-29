import { Platform } from 'react-native';
import { clinics } from '../data/samples';
import { formatTime, shortDate } from './format';
import { getState } from './store';

// Утас өөрөө сануулна: сервер хэрэггүй, апп хаалттай үед ч ирнэ.
// Багцыг бүхэлд нь import хийвэл Expo Go анхааруулга гаргадаг тул хэрэгтэй хэсгийг л авна.
import { cancelAllScheduledNotificationsAsync } from 'expo-notifications/build/cancelAllScheduledNotificationsAsync';
import { getPermissionsAsync, requestPermissionsAsync } from 'expo-notifications/build/NotificationPermissions';
import { setNotificationChannelAsync } from 'expo-notifications/build/setNotificationChannelAsync';
import { SchedulableTriggerInputTypes } from 'expo-notifications/build/Notifications.types';
import { setNotificationHandler } from 'expo-notifications/build/NotificationsHandler';
import { scheduleNotificationAsync } from 'expo-notifications/build/scheduleNotificationAsync';

const supported = Platform.OS !== 'web';
const DAY = 24 * 3600_000;

if (supported) {
  setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

/** Ирэх сануулгууд: вакцинаас 3 хоногийн өмнө ба өдөр нь 10:00 цагт, эмчийн цагаас нэг өдрийн өмнө. */
export function upcoming(now = Date.now()) {
  const { pets, appointments, settings } = getState();
  if (!settings.vaccine) return [];
  const list: { at: Date; title: string; body: string }[] = [];
  for (const pet of pets) for (const v of pet.vaccines) {
    if (!v.next) continue;
    for (const before of [3, 0]) {
      const at = new Date(v.next);
      at.setDate(at.getDate() - before);
      at.setHours(10, 0, 0, 0);
      list.push({ at, title: `${pet.name}: ${v.name}`, body: before ? `3 хоногийн дараа, ${shortDate(v.next)}-нд хийлгэнэ.` : 'Өнөөдөр хийлгэх өдөр.' });
    }
  }
  for (const a of appointments) {
    const clinic = clinics.find((c) => c.id === a.clinic)?.name;
    list.push({ at: new Date(new Date(a.at).getTime() - DAY), title: 'Маргааш эмчид үзүүлнэ', body: `${clinic}, ${formatTime(a.at)}` });
  }
  // iPhone нэг апп-д 64-өөс олон сануулга зөвшөөрдөггүй.
  return list.filter((x) => x.at.getTime() > now).sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 40);
}

let last = '';
let queue: Promise<void> = Promise.resolve();
/** Бүртгэл өөрчлөгдөх бүрд утасны сануулгыг шинэчилнэ. Давхар бүртгэхгүйн тулд дараалуулж ажиллуулна. */
export function syncReminders(): Promise<void> {
  queue = queue.catch(() => {}).then(sync);
  return queue;
}
async function sync() {
  if (!supported || !(await remindersOn())) return;
  const list = upcoming();
  const key = JSON.stringify(list);
  if (key === last) return;
  await cancelAllScheduledNotificationsAsync();
  for (const { at, title, body } of list) {
    await scheduleNotificationAsync({ content: { title, body }, trigger: { type: SchedulableTriggerInputTypes.DATE, date: at } });
  }
  last = key;
}

export const remindersOn = async () => supported && (await getPermissionsAsync()).granted;

/** Мэдэгдлийн зөвшөөрөл асууна. Зөвшөөрсөн бол сануулгуудыг бүртгэнэ. */
export async function askReminders(): Promise<boolean> {
  if (!supported) return false;
  // Android 13+ суваг үүссэний дараа л зөвшөөрөл асуудаг.
  if (Platform.OS === 'android') await setNotificationChannelAsync('default', { name: 'Сануулга', importance: 5 });
  const { granted } = await requestPermissionsAsync();
  if (granted) await syncReminders();
  return granted;
}

export async function testReminder(): Promise<boolean> {
  if (!(await askReminders())) return false;
  await scheduleNotificationAsync({
    content: { title: 'PetFinder', body: 'Сануулга ажиллаж байна.' },
    trigger: { type: SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5 },
  });
  return true;
}
