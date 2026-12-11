// What is on (src/data/aktiviteter.json), read in one place and handed on in the form the code works with (see tidy).
// withCourse adds the published course (asEvent in src/lib/kurs.ts). The browser's scripts get the course as data in the page,
// never by importing kurs.ts, so a draft never reaches the scripts every visitor downloads.
import stored from '../data/aktiviteter.json';
import { tidy, type Activities, type Event } from './aktiviteter';

export const akt = tidy(stored);
// on: what is on, from a draft (Klipperommet); left out, as saved
export const withCourse = (course: Event | null, on: Activities = akt) => course ? { ...on, events: [...on.events, course] } : on;
