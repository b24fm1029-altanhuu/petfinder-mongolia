import type { IconName } from '../components/icons';
import { useInbox } from './chats';
import { dayKey, daysLeft, timeAgo } from './format';
import { useStore } from './store';

export type Notif = { id: string; icon: IconName; title: string; text: string; to: string; isNew: boolean; soon?: boolean; due?: boolean };

const DAY = 24 * 3600_000;

/** Мэдэгдлийн жагсаалт: ирсэн мессеж, «харсан» мэдээ, вакцин, хооллолт, миний үйлдэл. */
export function useNotifs(): Notif[] {
  const { events, pets, settings, readNotifs, daily } = useStore();
  const { chats, sightings } = useInbox();
  const now = Date.now();
  const list: Omit<Notif, 'isNew'>[] = [];

  for (const c of chats ?? []) {
    if (c.unread) list.push({ id: `m-${c.id}-${c.lastAt}`, icon: 'message-circle', title: `${c.name}: шинэ мессеж`, text: c.last, to: `/chat/${c.id}` });
  }
  for (const x of sightings) {
    list.push({ id: `s-${x.id}`, icon: 'eye', title: 'Амьтныг тань харсан байна', text: `${x.place} · ${timeAgo(x.sentAt)}`, to: `/pet/${x.reportId}` });
  }
  if (settings.vaccine) {
    for (const pet of pets) for (const v of pet.vaccines) {
      if (v.next && new Date(v.next).getTime() - now < 14 * DAY) {
        list.push({ id: `v-${pet.id}-${v.name}-${v.next}`, icon: v.kind === 'pill' ? 'pill' : 'syringe', title: `${pet.name}: ${v.name.toLowerCase()}`, text: daysLeft(v.next).replace(/^./, (c) => c.toUpperCase()), to: '/pets', soon: true, due: true });
      }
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

  const own = new Set(events.map((e) => e.id)); // өөрийнх нь үйлдэл тул шинэ гэж тооцохгүй
  return list.map((n) => ({ ...n, isNew: !own.has(n.id) && !readNotifs.includes(n.id) }));
}
