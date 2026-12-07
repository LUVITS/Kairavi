/**
 * ============================================================================
 * BALLOON SURPRISE DATA (BALLOONS 1–7)
 * ============================================================================
 * - Balloons 1, 2, 4, 5, 6, 7 display photo surprises.
 *   Simply replace any image in /public/assets/balloons/ (1.jpg, 2.jpg, 4.jpg,
 *   5.jpg, 6.jpg, 7.jpg) or edit its `title`, `badge`, and `subtext` below.
 * - Balloon 3 opens the folded Secret Note text card (no image needed).
 */

import { secretBalloonMessages } from './messages';

export const balloonSurprises = [
  {
    number: 1,
    id: 'balloon-01',
    variant: 'photo',
    badge: 'Balloon 1',
    image: '/assets/balloons/1.jpg',
    title: 'Windswept Valley',
    subtext:
      'Towering mountain peaks, a silver river winding through the valley, breeze in your hair, and a smile brighter than the view.',
    objectPosition: 'center center',
  },
  {
    number: 2,
    id: 'balloon-02',
    variant: 'golden',
    badge: 'Balloon 2',
    image: '/assets/balloons/2.jpg',
    title: 'Under the Tall Pine',
    subtext:
      'Misty mountain ridges, drifting sunlit clouds past ancient pine branches, and a radiant smile standing effortlessly tall.',
    objectPosition: 'center center',
  },
  {
    number: 3,
    id: 'balloon-03',
    variant: 'note',
    badge: 'Balloon 3 · Secret Note',
    note: secretBalloonMessages[0],
  },
  {
    number: 4,
    id: 'balloon-04',
    variant: 'photo',
    badge: 'Balloon 4',
    image: '/assets/balloons/4.jpg',
    title: 'Balloon 4 · Golden Hour',
    subtext: 'Golden hour shadows and the quiet magic of slow evenings.',
    objectPosition: 'center 22%',
  },
  {
    number: 5,
    id: 'balloon-05',
    variant: 'photo',
    badge: 'Balloon 5',
    image: '/assets/balloons/5.jpg',
    title: 'Fluffiest Mountain Hug',
    subtext:
      'Sunset light on distant peaks, prayer flags fluttering over white stupas, and the warmest hug with a gentle furry friend.',
    objectPosition: 'center 36%',
  },
  {
    number: 6,
    id: 'balloon-06',
    variant: 'photo',
    badge: 'Balloon 6',
    image: '/assets/balloons/6.jpg',
    title: 'Pastel Hilltop Sunset',
    subtext:
      'Pastel sunset clouds drifting above misty green ridges, cool mountain twilight, and a smile glowing brighter than the evening sky.',
    objectPosition: 'center center',
  },
  {
    number: 7,
    id: 'balloon-07',
    variant: 'photo',
    badge: 'Balloon 7',
    image: '/assets/balloons/7.jpg',
    title: 'Peace in the Pines',
    subtext: 'Misty mountain air, a tall pine trunk, and the calmest kind of happiness.',
    objectPosition: '50% 35%',
  },
];
