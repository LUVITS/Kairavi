/**
 * ============================================================================
 * PHOTOGRAPH MEMORY MAPPING
 * ============================================================================
 * HOW TO REPLACE WITH YOUR OWN PHOTOS:
 * 1. Put your personal photographs inside: /public/assets/photos/
 * 2. Keep the exact filenames below (memory-01.jpg ... memory-14.jpg) OR
 *    update the `image` paths in this file to match your filenames.
 * 3. Adjust `objectPosition` (e.g. "center 25%" or "50% 20%") if a face is
 *    near the top edge of a portrait or landscape photo.
 * 4. Customize `caption`, `date`, and `category` to match each real moment!
 */

export const photos = [
  {
    id: 'memory-01',
    image: '/assets/photos/memory-01.jpg',
    caption: '',
    date: '',
    category: 'Beautiful Moments',
    balloonId: 'balloon-01',
    objectPosition: 'center center',
    rotation: -2.5,
  },
  {
    id: 'memory-02',
    image: '/assets/photos/memory-02.jpg',
    caption: '',
    date: '',
    category: 'Little Memories',
    balloonId: 'balloon-02',
    objectPosition: 'center center',
    rotation: 2.2,
  },
  {
    id: 'memory-03',
    image: '/assets/photos/memory-03.jpg',
    caption: '',
    date: '',
    category: 'Special Days',
    balloonId: 'balloon-03',
    objectPosition: 'center center',
    rotation: -1.8,
  },
  {
    id: 'memory-04',
    image: '/assets/photos/memory-04.jpg',
    caption: '',
    date: '',
    category: 'Favourite Pictures',
    balloonId: 'balloon-04',
    objectPosition: 'center center',
    rotation: 3.1,
  },
  {
    id: 'memory-05',
    image: '/assets/photos/memory-05.jpg',
    caption: '',
    date: '',
    category: 'Beautiful Moments',
    balloonId: 'balloon-05',
    objectPosition: 'center center',
    rotation: -2.9,
  },
  {
    id: 'memory-06',
    image: '/assets/photos/memory-06.jpg',
    caption: 'Salt air, soft waves, and footprints fading in pastel sand.',
    date: 'By the Coast',
    category: 'Favourite Pictures',
    balloonId: 'balloon-06',
    objectPosition: 'center center',
    rotation: 1.7,
  },
  {
    id: 'memory-07',
    image: '/assets/photos/memory-07.jpg',
    caption: 'Raindrops on glass and the coziest corner table in town.',
    date: 'Rainy Afternoon',
    category: 'Little Memories',
    balloonId: 'balloon-07',
    objectPosition: 'center center',
    rotation: -1.4,
  },
  {
    id: 'memory-08',
    image: '/assets/photos/memory-08.jpg',
    caption: 'Fresh wildflowers wrapped in kraft paper just because.',
    date: 'Little Bouquet',
    category: 'Little Memories',
    balloonId: 'balloon-08',
    objectPosition: 'center center',
    rotation: 2.6,
  },
  {
    id: 'memory-09',
    image: '/assets/photos/memory-09.jpg',
    caption: 'City lights melting into bokeh through the car window.',
    date: 'Late Drive',
    category: 'Beautiful Moments',
    balloonId: 'balloon-09',
    objectPosition: 'center center',
    rotation: -2.1,
  },
  {
    id: 'memory-10',
    image: '/assets/photos/memory-10.jpg',
    caption: 'Sparklers writing bright ribbons against the velvet night.',
    date: 'Celebration Night',
    category: 'Special Days',
    balloonId: 'balloon-10',
    objectPosition: 'center center',
    rotation: 2.4,
  },
  {
    id: 'memory-11',
    image: '/assets/photos/memory-11.jpg',
    caption: 'Snow-dusted pines glowing beneath a soft rose-pink mountain dawn.',
    date: 'Early Sunrise',
    category: 'Favourite Pictures',
    balloonId: 'balloon-11',
    objectPosition: 'center center',
    rotation: -3.2,
  },
  {
    id: 'memory-12',
    image: '/assets/photos/memory-12.jpg',
    caption: 'A quiet picnic, warm pastries, and the best kind of stillness.',
    date: 'Park Blanket',
    category: 'Little Memories',
    balloonId: 'balloon-12',
    objectPosition: 'center center',
    rotation: 1.9,
  },
  {
    id: 'memory-13',
    image: '/assets/photos/memory-13.jpg',
    caption: 'Old vinyl records spinning warm melodies at dusk.',
    date: 'Vinyl Dusk',
    category: 'Beautiful Moments',
    balloonId: 'balloon-13',
    objectPosition: 'center center',
    rotation: -1.6,
  },
  {
    id: 'memory-14',
    image: '/assets/photos/memory-14.jpg',
    caption: 'Stargazing under a clear midnight sky full of quiet wishes.',
    date: 'Midnight Sky',
    category: 'Special Days',
    balloonId: 'balloon-14',
    objectPosition: 'center center',
    rotation: 2.8,
  },
];

export const getPhotoById = (id) => photos.find((p) => p.id === id) || photos[0];
