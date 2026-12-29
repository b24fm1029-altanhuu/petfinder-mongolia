import type { IconName } from '../components/icons';
import { clinics } from '../data/samples';
import { dayKey, daysLeft, formatTime, hoursAgo, shortDate, timeAgo } from './format';
import { useStore } from './store';

export type Notif = { id: string; icon: IconName; title: string; text: string; to: string; isNew: boolean; soon?: boolean; due?: boolean };

const DAY = 24 * 3600_000;

/** Мэдэгдлийн жагсаалт: амьтны бүртгэл, эмчийн цаг, таны үйлдэл болон хоёр жишээ мэдэгдэл. */
export function useNotifs(): Notif[] {
  const { events, pets, appointments, settings, readNotifs, daily } = useStore();
  const now = Date.now();
  const list: Omit<Notif, 'isNew'>[] = [];

  if (settings.match) list.push({ id: 'sample-match', icon: 'search', title: 'Балттай төстэй амьтан олдлоо', text: 'Жишээ · 1 цагийн өмнө', to: '/match/s1' });
  if (settings.vaccine) {
    for (const pet of pets) for (const v of pet.vaccines) {
      if (v.next && new Date(v.next).getTime() - now < 14 * DAY) {
        list.push({ id: `v-${pet.id}-${v.name}-${v.next}`, icon: v.kind === 'pill' ? 'pill' : 'syringe', title: `${pet.name}: ${v.name.toLowerCase()}`, text: daysLeft(v.next).replace(/^./, (c) => c.toUpperCase()), to: '/pets', soon: true, due: true });
      }
    }
    for (const a of appointments) {
      const at = new Date(a.at).getTime();
      if (at > now) list.push({ id: `a-${a.clinic}-${a.at}`, icon: 'calendar', due: true, title: 'Эмчийн цаг', text: `${clinics.find((c) => c.id === a.clinic)?.name} · ${shortDate(a.at)}, ${formatTime(a.at)}`, to: `/vet/${a.clinic}` });
    }
  }
  if (settings.feeding) {
    const hour = new Date().getHours() + new Date().getMinutes() / 60;
    for (const pet of pets) {
      const fed = daily[`${pet.id}:${dayKey()}`]?.fed ?? [];
      const meal = hour >= 18 ? 1 : hour >= 7.5 ? 0 : -1;
      if (meal >= 0 && !fed[meal]) list.push({ id: `f-${pet.id}-${dayKey()}-${meal}`, icon: 'utensils', title: 'Хооллох цаг', text: `${pet.name} · ${meal ? '18:00' : '07:30'}`, to: '/food' });
    }
  }
  events.forEach((e) => list.push({ id: e.id, icon: e.icon, title: e.title, text: `${e.text} · ${timeAgo(e.at)}`, to: e.to }));
  if (settings.nearby) list.push({ id: 'sample-near', icon: 'map-pin', title: 'Ойролцоо шинэ зар гарлаа', text: `Жишээ · 13-р хороолол · ${timeAgo(hoursAgo(5))}`, to: '/pet/s5' });

  const own = new Set(events.map((e) => e.id)); // өөрийнх нь үйлдэл тул шинэ гэж тооцохгүй
  return list.map((n) => ({ ...n, isNew: !own.has(n.id) && !readNotifs.includes(n.id) }));
}
