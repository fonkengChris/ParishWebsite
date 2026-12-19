import { useEffect, useState } from 'react';
import {
  announcementsAPI,
  eventsAPI,
  liturgicalDayAPI,
  massScheduleAPI,
  missionStationsAPI,
  sacramentsAPI,
} from '../services/api';
import type { Announcement, Event, LiturgicalDay, MassSchedule, MissionStation, Sacrament } from '../types';
import { entriesForStation, pickParishChurch } from '../utils/schedule';

/**
 * Shared, once-per-visit reads of public parish data. The header, the footer
 * and the Home page all need the same few things; each request runs once per
 * page load and every caller shares the result. A failed request is dropped
 * from the cache so the next mount can try again.
 */
const cache = new Map<string, Promise<unknown>>();

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  let promise = cache.get(key) as Promise<T> | undefined;
  if (!promise) {
    promise = load();
    cache.set(key, promise);
    promise.catch(() => cache.delete(key));
  }
  return promise;
}

/** The value plus whether the request has finished (successfully or not). */
function useCachedState<T>(key: string, load: () => Promise<T>, initial: T): { value: T; loaded: boolean } {
  const [state, setState] = useState<{ value: T; loaded: boolean }>({ value: initial, loaded: false });
  useEffect(() => {
    let alive = true;
    cached(key, load)
      .then((v) => alive && setState({ value: v, loaded: true }))
      .catch((error) => {
        console.error(`Error loading ${key}:`, error);
        if (alive) setState((s) => ({ ...s, loaded: true }));
      });
    return () => {
      alive = false;
    };
    // `load` is a module-level function per key; the key alone identifies the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

const useCached = <T,>(key: string, load: () => Promise<T>, initial: T): T =>
  useCachedState(key, load, initial).value;

export interface ParishSchedule {
  stations: MissionStation[];
  church?: MissionStation;
  /** The parish church's active entries, sorted by weekday then time. */
  entries: MassSchedule[];
  loaded: boolean;
}

const loadSchedule = async (): Promise<ParishSchedule> => {
  const [stations, schedules] = await Promise.all([missionStationsAPI.getAll(), massScheduleAPI.getAll()]);
  const church = pickParishChurch(stations);
  return { stations, church, entries: entriesForStation(schedules, church), loaded: true };
};

/** The parish church's weekly schedule (Mass, Confession, Adoration…). */
export const useParishSchedule = () =>
  useCached<ParishSchedule>('schedule', loadSchedule, { stations: [], entries: [], loaded: false });

/** Today's season and week of the Church's year, or null until it loads. */
export const useLiturgicalDay = () =>
  useCached<LiturgicalDay | null>('liturgical-day', () => liturgicalDayAPI.get(), null);

const loadSacraments = async () =>
  (await sacramentsAPI.getAll())
    .filter((s) => s.isActive !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

/** Active sacraments, in the parish's order. */
export const useSacraments = () => useCached<Sacrament[]>('sacraments', loadSacraments, []);

/** The same list, plus whether it has loaded (so a page can tell "none" from "not yet"). */
export const useSacramentsState = () => {
  const { value, loaded } = useCachedState<Sacrament[]>('sacraments', loadSacraments, []);
  return { sacraments: value, loaded };
};

/** Active events that haven't ended yet, soonest first. */
export const useUpcomingEvents = () =>
  useCached<Event[]>(
    'upcoming-events',
    async () => {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      return (await eventsAPI.getAll())
        .filter((e) => new Date(e.endDate || e.startDate) >= startOfToday)
        .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    },
    []
  );

/** The latest announcements, newest first as the API returns them. */
export const useAnnouncements = () =>
  useCached<Announcement[]>('announcements', () => announcementsAPI.getAll(), []);
