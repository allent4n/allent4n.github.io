/* =====================================================================
   TRAVELS: placeholder content.
   This file shows sample trips until real photos are added. To add yours,
   put one folder per trip in ~/Documents/travel-photos and run
       python3 tools/travel.py
   The script resizes the photos, removes their location data and replaces
   this file. See README.md, "Travels page".
   ===================================================================== */
window.TRAVEL = {
  "version": 1,
  "placeholder": true,
  "home": { "name": "Hong Kong", "lat": 22.3, "lng": 114.2 },
  "trips": [
    {
      "id": "sample-mountains", "title": "Mountain town", "place": "Place, Country", "date": "2026-08",
      "lat": 46.6, "lng": 8.0,
      "story": ["A short note about the trip goes here.", "Longer stories appear when a reader picks Full detail."],
      "media": [
        { "type": "photo", "placeholder": "mountains", "w": 3, "h": 2 },
        { "type": "photo", "placeholder": "mountains", "w": 2, "h": 3 },
        { "type": "video", "placeholder": "mountains", "w": 16, "h": 9 },
        { "type": "photo", "placeholder": "trees", "w": 3, "h": 2 },
        { "type": "photo", "placeholder": "mountains", "w": 1, "h": 1 },
        { "type": "photo", "placeholder": "street", "w": 4, "h": 3 },
        { "type": "photo", "placeholder": "mountains", "w": 3, "h": 2 },
        { "type": "photo", "placeholder": "bridge", "w": 2, "h": 3 }
      ]
    },
    {
      "id": "sample-sea", "title": "Seaside weekend", "place": "Place, Country", "date": "2025-12",
      "lat": -8.4, "lng": 115.2,
      "story": ["A short note about the trip goes here.", "Longer stories appear when a reader picks Full detail."],
      "media": [
        { "type": "photo", "placeholder": "sea", "w": 3, "h": 2 },
        { "type": "video", "placeholder": "sea", "w": 9, "h": 16 },
        { "type": "photo", "placeholder": "sea", "w": 4, "h": 3 },
        { "type": "photo", "placeholder": "trees", "w": 2, "h": 3 },
        { "type": "photo", "placeholder": "sea", "w": 3, "h": 2 },
        { "type": "video", "placeholder": "sea", "w": 16, "h": 9 },
        { "type": "photo", "placeholder": "sea", "w": 3, "h": 2 }
      ]
    },
    {
      "id": "sample-city", "title": "City lights", "place": "Place, Country", "date": "2025-07",
      "lat": 35.7, "lng": 139.7,
      "story": ["A short note about the trip goes here.", "Longer stories appear when a reader picks Full detail."],
      "media": [
        { "type": "photo", "placeholder": "city", "w": 3, "h": 2 },
        { "type": "photo", "placeholder": "city", "w": 2, "h": 3 },
        { "type": "photo", "placeholder": "street", "w": 3, "h": 2 },
        { "type": "photo", "placeholder": "city", "w": 1, "h": 1 },
        { "type": "photo", "placeholder": "city", "w": 3, "h": 2 },
        { "type": "photo", "placeholder": "bridge", "w": 2, "h": 3 },
        { "type": "photo", "placeholder": "city", "w": 4, "h": 3 },
        { "type": "photo", "placeholder": "city", "w": 3, "h": 2 },
        { "type": "photo", "placeholder": "street", "w": 3, "h": 2 }
      ]
    },
    {
      "id": "sample-street", "title": "Old streets", "place": "Place, Country", "date": "2024-11",
      "lat": 41.4, "lng": 2.2,
      "story": ["A short note about the trip goes here.", "Longer stories appear when a reader picks Full detail."],
      "media": [
        { "type": "photo", "placeholder": "street", "w": 3, "h": 2 },
        { "type": "photo", "placeholder": "street", "w": 2, "h": 3 },
        { "type": "video", "placeholder": "street", "w": 16, "h": 9 },
        { "type": "photo", "placeholder": "city", "w": 4, "h": 3 },
        { "type": "photo", "placeholder": "street", "w": 3, "h": 2 }
      ]
    },
    {
      "id": "sample-trees", "title": "Autumn walk", "place": "Place, Country", "date": "2024-04",
      "lat": 37.8, "lng": -122.4,
      "story": ["A short note about the trip goes here.", "Longer stories appear when a reader picks Full detail."],
      "media": [
        { "type": "photo", "placeholder": "trees", "w": 3, "h": 2 },
        { "type": "photo", "placeholder": "trees", "w": 2, "h": 3 },
        { "type": "photo", "placeholder": "mountains", "w": 3, "h": 2 },
        { "type": "photo", "placeholder": "trees", "w": 2, "h": 3 },
        { "type": "photo", "placeholder": "trees", "w": 1, "h": 1 },
        { "type": "photo", "placeholder": "street", "w": 3, "h": 2 }
      ]
    },
    {
      "id": "sample-bridge", "title": "Lakes and bridges", "place": "Place, Country", "date": "2023-09",
      "lat": -33.9, "lng": 151.2,
      "story": ["A short note about the trip goes here.", "Longer stories appear when a reader picks Full detail."],
      "media": [
        { "type": "photo", "placeholder": "bridge", "w": 3, "h": 2 },
        { "type": "video", "placeholder": "bridge", "w": 16, "h": 9 },
        { "type": "photo", "placeholder": "bridge", "w": 2, "h": 3 },
        { "type": "photo", "placeholder": "sea", "w": 3, "h": 2 }
      ]
    }
  ]
};
