// What is on (src/data/aktiviteter.json), read in one place and handed on in the form the code works with (see tidy).
import stored from '../data/aktiviteter.json';
import { tidy } from './aktiviteter';

export const akt = tidy(stored);
