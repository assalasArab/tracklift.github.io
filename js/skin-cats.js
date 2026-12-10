/* Généré par l'outil de réglage (_bench/calibre.py) : ne pas modifier à la main.
   chests : les coffres par catégorie (un coffre sans skin n'apparaît pas)
   of     : skin → coffres où on le gagne (un skin sans coffre reste dans le coffre classique)
   extra  : skins ajoutés avec l'outil (même forme que js/cosmetics.js, gagnés au coffre)
   edit   : skin → nom, rareté ou chance (weight, 0 = retiré du coffre) changés avec l'outil
   lots   : lot du coffre (points, bons, teinture) → chance changée avec l'outil */
export const SKIN_CATS = {
  "chests": [
    {
      "id": "jeux",
      "fr": "Jeux vidéo",
      "en": "Video games"
    },
    {
      "id": "comics",
      "fr": "Comics",
      "en": "Comics"
    }
  ],
  "of": {
    "chapeau-berzerk": [
      "jeux"
    ]
  },
  "extra": [
    {
      "id": "chapeau-berzerk",
      "slot": "hat",
      "fr": "Berzerk",
      "en": "Berzerk",
      "rarity": "mythic",
      "art": {
        "hat": "berzerk"
      },
      "weight": 1
    }
  ]
};
